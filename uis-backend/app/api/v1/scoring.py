"""
app/api/v1/scoring.py — 사정 실행 (SSE) + 결과 조회 + 확정 + 충원합격
"""
import asyncio, json
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db, AsyncSessionLocal
from app.core.deps import get_current_user, require_roles
from app.models.user import User
from app.models.admission import (
    Applicant, RecruitmentUnit, ScoringSession, ScoringResult, PassStatus,
    ScoreFormula, ViolencePolicy,
)
from app.engines.scoring_engine import (
    ApplicantInput, SubjectInput, score_one, rank_and_assign,
)

router = APIRouter(prefix="/scoring", tags=["사정엔진"])
_session_status: dict[int, dict] = {}


@router.post("/run/{plan_id}", summary="사정 실행 (SSE)")
async def run_scoring(
    plan_id: int,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_roles(current_user, ["ADMIN", "SUPER_ADMIN"])
    session = ScoringSession(plan_id=plan_id, school_code=current_user.school_code,
                             triggered_by=current_user.id, status="RUNNING")
    db.add(session); await db.flush()
    sid = session.id
    _session_status[sid] = {"progress":0,"status":"RUNNING","logs":[],"total":0,"processed":0}
    background_tasks.add_task(_run_bg, sid, plan_id)

    async def stream():
        timeout, elapsed, last = 600, 0, -1
        while elapsed < timeout:
            await asyncio.sleep(0.5); elapsed += 0.5
            st = _session_status.get(sid, {})
            prog = st.get("progress", 0)
            if prog != last or st.get("logs"):
                yield f"data: {json.dumps({**st, 'session_id': sid})}\n\n"
                _session_status[sid]["logs"] = []; last = prog
            if st.get("status") in ("DONE","FAILED"): break
    return StreamingResponse(stream(), media_type="text/event-stream")


async def _run_bg(sid: int, plan_id: int):
    async with AsyncSessionLocal() as db:
        try:
            def push(msg, prog, proc=0, total=0):
                _session_status[sid].update({"progress":prog,"total":total,"processed":proc})
                _session_status[sid]["logs"].append({"time":datetime.now().strftime("%H:%M:%S"),"msg":msg})

            # 1. 모집단위
            ur = await db.execute(select(RecruitmentUnit).where(RecruitmentUnit.plan_id==plan_id))
            unit_cache = {u.id: u for u in ur.scalars().all()}
            push("모집단위 로드 완료", 8)

            # 2. 수험생 + 과목성적
            ar = await db.execute(
                select(Applicant).where(Applicant.plan_id==plan_id, Applicant.deleted_at.is_(None))
                .options(selectinload(Applicant.subject_grades))
            )
            applicants = ar.scalars().all()
            total = len(applicants)
            push(f"수험생 {total:,}명 로드", 18, 0, total)

            # 3. 점수 산출
            all_outputs, unit_groups = {}, {}
            for ap in applicants:
                unit = unit_cache.get(ap.unit_id)
                formula  = ScoreFormula(unit.score_formula)     if unit and unit.score_formula    else ScoreFormula.STANDARD
                vpolicy  = ViolencePolicy(unit.violence_policy) if unit and unit.violence_policy  else ViolencePolicy.STANDARD
                subjs = [SubjectInput(
                    subject_area=g.subject_area or "기타",
                    subject_name=g.subject_name,
                    grade=g.grade,
                    credit_unit=g.credit_unit or 1,
                    subject_type=g.subject_type or "일반",
                    school_year=g.school_year,
                ) for g in ap.subject_grades]
                inp = ApplicantInput(
                    applicant_id=ap.id, exam_no=ap.exam_no, name=ap.name,
                    department=unit.department if unit else "",
                    formula=formula, violence_policy=vpolicy,
                    subjects=subjs, violence_code=ap.violence_code or 0,
                    absence_days=ap.absence_days or 0,
                )
                out = score_one(inp)
                all_outputs[ap.id] = out
                unit_groups.setdefault(ap.unit_id or 0, []).append((ap, out))
            push(f"점수 산출 완료 ({total:,}명)", 62, total, total)

            # 4. 순위 산정
            push("순위 산정 중...", 75)
            all_ranked = []
            for uid, pairs in unit_groups.items():
                unit = unit_cache.get(uid)
                outs = [out for _, out in pairs]
                ranked = rank_and_assign(outs, unit.quota_inner if unit else 0, unit.quota_outer if unit else 0)
                all_ranked.extend(ranked)
            push("동점자 처리 완료", 84)

            # 5. DB 저장
            push("결과 저장 중...", 90)
            await db.execute(text("DELETE FROM scoring_results WHERE applicant_id IN (SELECT id FROM applicants WHERE plan_id=:pid AND deleted_at IS NULL)"), {"pid":plan_id})
            now = datetime.now(timezone.utc)
            for r in all_ranked:
                out = all_outputs.get(r["applicant_id"])
                ps  = r["pass_status"]
                db.add(ScoringResult(
                    applicant_id=r["applicant_id"], session_id=sid,
                    avg_grade=r.get("avg_grade"),
                    subject_score=out.subject_score if out else None,
                    violence_penalty=out.violence_penalty if out else 0,
                    total_score=r.get("total_score"),
                    max_score=out.max_score if out else None,
                    is_excluded=ps=="EXCLUDED",
                    exclusion_reason=out.exclusion_reason if out else None,
                    dept_rank=r.get("rank"),
                    reserve_no=r.get("reserve_no"),
                    pass_status=PassStatus[ps] if ps in PassStatus.__members__ else PassStatus.FAIL,
                    calculated_at=now,
                ))

            # 세션 완료
            sr = await db.execute(select(ScoringSession).where(ScoringSession.id==sid))
            s = sr.scalar_one()
            s.status="DONE"; s.finished_at=now; s.total_count=total; s.processed_count=total

            await db.commit()
            pass_n   = sum(1 for r in all_ranked if r["pass_status"]=="PASS")
            res_n    = sum(1 for r in all_ranked if r["pass_status"]=="RESERVE")
            excl_n   = sum(1 for r in all_ranked if r["pass_status"]=="EXCLUDED")
            push(f"완료 — 합격 {pass_n}명 예비 {res_n}명 사정제외 {excl_n}명", 100, total, total)
            _session_status[sid].update({"status":"DONE","result":{"pass":pass_n,"reserve":res_n,"excluded":excl_n,"total":total}})

        except Exception as e:
            await db.rollback()
            _session_status[sid].update({"status":"FAILED","message":str(e)})


@router.get("/results/{plan_id}", summary="사정 결과 조회")
async def get_results(
    plan_id: int,
    unit_id: Optional[int]=None,
    pass_only: bool=False,
    page: int=1, size: int=100,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(text("""
        SELECT a.exam_no, a.name, ru.college, ru.department,
               sr.avg_grade, sr.subject_score, sr.violence_penalty,
               sr.total_score, sr.max_score,
               sr.dept_rank, sr.reserve_no, sr.pass_status,
               sr.is_excluded, sr.exclusion_reason, sr.calculated_at
        FROM scoring_results sr
        JOIN applicants a ON a.id=sr.applicant_id
        LEFT JOIN recruitment_units ru ON ru.id=a.unit_id
        WHERE a.plan_id=:pid AND a.deleted_at IS NULL
          AND (:uid IS NULL OR a.unit_id=:uid)
          AND (:pass_only=false OR sr.pass_status IN ('PASS','PASS_UPGRADE'))
        ORDER BY ru.department, sr.dept_rank NULLS LAST, sr.total_score DESC
        LIMIT :sz OFFSET :off
    """), {"pid":plan_id,"uid":unit_id,"pass_only":pass_only,"sz":size,"off":(page-1)*size})
    total = await db.scalar(text("SELECT COUNT(*) FROM scoring_results sr JOIN applicants a ON a.id=sr.applicant_id WHERE a.plan_id=:pid AND a.deleted_at IS NULL AND (:uid IS NULL OR a.unit_id=:uid)"),{"pid":plan_id,"uid":unit_id}) or 0
    return {"total":total,"page":page,"size":size,"items":[dict(r._mapping) for r in result.fetchall()]}


@router.get("/results/{plan_id}/summary", summary="모집단위별 요약 통계")
async def results_summary(plan_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    r = await db.execute(text("""
        SELECT ru.college, ru.department, ru.quota_inner, ru.quota_outer,
               COUNT(a.id) AS applicant_count,
               COUNT(CASE WHEN sr.pass_status='PASS'    THEN 1 END) AS pass_count,
               COUNT(CASE WHEN sr.pass_status='RESERVE' THEN 1 END) AS reserve_count,
               COUNT(CASE WHEN sr.is_excluded=true      THEN 1 END) AS excluded_count,
               MIN(CASE WHEN sr.pass_status='PASS' THEN sr.total_score END) AS pass_min,
               ROUND(AVG(CASE WHEN sr.pass_status='PASS' THEN sr.avg_grade END)::numeric,3) AS pass_avg_grade
        FROM recruitment_units ru
        LEFT JOIN applicants a ON a.unit_id=ru.id AND a.plan_id=:pid AND a.deleted_at IS NULL
        LEFT JOIN scoring_results sr ON sr.applicant_id=a.id
        WHERE ru.plan_id=:pid GROUP BY ru.college,ru.department,ru.quota_inner,ru.quota_outer
        ORDER BY ru.college,ru.department
    """),{"pid":plan_id})
    return [dict(x._mapping) for x in r.fetchall()]


@router.post("/results/{plan_id}/confirm", summary="사정 결과 확정")
async def confirm(plan_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    require_roles(current_user, ["ADMIN","SUPER_ADMIN"])
    now = datetime.now(timezone.utc)
    r = await db.execute(text("UPDATE scoring_results sr SET confirmed_at=:now FROM applicants a WHERE sr.applicant_id=a.id AND a.plan_id=:pid AND sr.confirmed_at IS NULL RETURNING sr.id"),{"pid":plan_id,"now":now})
    return {"confirmed": len(r.fetchall()), "confirmed_at": now.isoformat()}


@router.post("/fillup/{plan_id}", summary="충원합격 처리")
async def fillup(plan_id: int, applicant_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    require_roles(current_user, ["ADMIN","SUPER_ADMIN"])
    sr_res = await db.execute(select(ScoringResult).where(ScoringResult.applicant_id==applicant_id))
    sr = sr_res.scalar_one_or_none()
    if not sr: raise HTTPException(404, "사정 결과 없음")
    if sr.pass_status != PassStatus.RESERVE: raise HTTPException(400, "예비합격자만 충원합격 처리 가능")
    old_reserve = sr.reserve_no or 0
    sr.pass_status = PassStatus.PASS_UPGRADE
    sr.confirmed_at = datetime.now(timezone.utc)
    ap_res = await db.execute(select(Applicant).where(Applicant.id==applicant_id))
    ap = ap_res.scalar_one()
    await db.execute(text("UPDATE scoring_results sr SET reserve_no=reserve_no-1 FROM applicants a WHERE sr.applicant_id=a.id AND a.unit_id=:uid AND sr.pass_status='RESERVE' AND sr.reserve_no>:old"),{"uid":ap.unit_id,"old":old_reserve})
    return {"success":True, "applicant_id":applicant_id, "new_status":"PASS_UPGRADE"}


@router.get("/sessions/{plan_id}", summary="사정 세션 목록")
async def sessions(plan_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    r = await db.execute(select(ScoringSession).where(ScoringSession.plan_id==plan_id).order_by(ScoringSession.started_at.desc()))
    return [{"id":s.id,"status":s.status,"total_count":s.total_count,"processed_count":s.processed_count,"started_at":s.started_at.isoformat() if s.started_at else None,"finished_at":s.finished_at.isoformat() if s.finished_at else None} for s in r.scalars().all()]
