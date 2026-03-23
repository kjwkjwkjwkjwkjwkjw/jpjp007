"""
app/api/v1/db3.py
─────────────────
학생부 DB3 파일 업로드 → 파싱 → PostgreSQL 저장 → 사정엔진 연결
"""
import os
import asyncio
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy import select, delete, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db, AsyncSessionLocal
from app.core.deps import get_current_user, require_roles
from app.models.user import User
from app.models.admission import (
    Applicant, SubjectGrade, ScoringResult, RecruitmentUnit
)
from app.engines.parsers import parse_db3_bytes, parse_db3_behavior
from app.engines.scoring_engine import (
    ApplicantInput, SubjectInput, ScoreFormula, ViolencePolicy, score_one
)

router = APIRouter(prefix="/db3", tags=["학생부 DB3"])

# 태스크 상태 저장 (프로덕션: Redis)
_tasks: dict[str, dict] = {}


@router.post("/upload", summary="DB3 파일 업로드 및 파싱")
async def upload_db3(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    plan_id: int = Form(...),
    overwrite: bool = Form(False),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_roles(current_user, ["ADMIN", "SUPER_ADMIN"])

    if not file.filename.endswith((".db3", ".sqlite", ".db")):
        raise HTTPException(400, "DB3/SQLite 파일만 업로드 가능합니다")

    db3_bytes = await file.read()

    try:
        raw_subjects = parse_db3_bytes(db3_bytes)
        behavior_rows = parse_db3_behavior(db3_bytes)
    except ValueError as e:
        raise HTTPException(422, str(e))

    # 학생별 그룹핑
    student_map: dict[str, list] = {}
    for row in raw_subjects:
        student_map.setdefault(row["student_id"], []).append(row)

    behavior_map = {b["student_id"]: b["violation_code"] for b in behavior_rows}

    task_id = f"db3_{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}_{current_user.id}"
    _tasks[task_id] = {"status": "QUEUED", "progress": 0, "total": len(student_map)}

    background_tasks.add_task(
        _save_db3, task_id, plan_id, student_map, behavior_map, overwrite
    )

    return {
        "task_id": task_id,
        "stats": {
            "total_students": len(student_map),
            "total_subjects": len(raw_subjects),
            "behavior_records": len(behavior_rows),
        }
    }


async def _save_db3(
    task_id: str,
    plan_id: int,
    student_map: dict,
    behavior_map: dict,
    overwrite: bool,
):
    async with AsyncSessionLocal() as db:
        try:
            total  = len(student_map)
            saved  = 0
            not_found = []

            for sid, subjects in student_map.items():
                res = await db.execute(
                    select(Applicant).where(
                        Applicant.exam_no == sid,
                        Applicant.plan_id == plan_id,
                    )
                )
                ap = res.scalar_one_or_none()
                if not ap:
                    not_found.append(sid)
                    continue

                if overwrite:
                    await db.execute(
                        delete(SubjectGrade).where(SubjectGrade.applicant_id == ap.id)
                    )

                for s in subjects:
                    db.add(SubjectGrade(
                        applicant_id = ap.id,
                        subject_area = s["subject_area"],
                        subject_name = s["subject_name"],
                        grade        = s["grade"],
                        credit_unit  = s["credit_unit"],
                        subject_type = s["subject_type"],
                        school_year  = s["school_year"],
                        semester     = s["semester"],
                        achievement  = s["achievement"],
                    ))

                v_code = behavior_map.get(sid, 0)
                if v_code > 0:
                    ap.violence_code = v_code

                saved += 1
                _tasks[task_id]["progress"] = round(saved / total * 100)

            await db.commit()
            _tasks[task_id] = {
                "status": "DONE", "progress": 100,
                "saved": saved, "not_found": not_found,
                "message": f"저장 완료: {saved}명 / 미매칭: {len(not_found)}명",
            }

        except Exception as e:
            await db.rollback()
            _tasks[task_id] = {"status": "FAILED", "message": str(e), "progress": 0}


@router.get("/upload-status/{task_id}", summary="업로드 진행 상태")
async def get_upload_status(task_id: str, current_user: User = Depends(get_current_user)):
    st = _tasks.get(task_id)
    if not st:
        raise HTTPException(404, "태스크를 찾을 수 없습니다")
    return st


@router.get("/status", summary="DB3 로드 현황 요약")
async def get_db3_status(
    plan_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(text("""
        SELECT
            COUNT(DISTINCT a.id)   FILTER (WHERE sg.id IS NOT NULL) AS applicants_with_grades,
            COUNT(sg.id)                                              AS total_subject_records,
            COUNT(DISTINCT a.id)   FILTER (WHERE a.violence_code > 0) AS applicants_with_behavior
        FROM applicants a
        LEFT JOIN subject_grades sg ON sg.applicant_id = a.id
        WHERE a.plan_id = :pid AND a.deleted_at IS NULL
    """), {"pid": plan_id})
    row = result.one()
    return {
        "plan_id": plan_id,
        "applicants_with_grades":    row[0] or 0,
        "total_subject_records":     row[1] or 0,
        "applicants_with_behavior":  row[2] or 0,
    }


@router.get("/subjects/{exam_no}", summary="수험생 과목 성적 조회")
async def get_subjects(
    exam_no: str,
    plan_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    res = await db.execute(
        select(Applicant).where(Applicant.exam_no == exam_no, Applicant.plan_id == plan_id)
    )
    ap = res.scalar_one_or_none()
    if not ap:
        raise HTTPException(404, "수험생을 찾을 수 없습니다")

    res2 = await db.execute(
        select(SubjectGrade)
        .where(SubjectGrade.applicant_id == ap.id)
        .order_by(SubjectGrade.school_year, SubjectGrade.semester)
    )
    grades = res2.scalars().all()

    # 즉시 산출 (저장 안 함)
    unit_res = await db.execute(
        select(RecruitmentUnit).where(RecruitmentUnit.id == ap.unit_id)
    )
    unit = unit_res.scalar_one_or_none()
    formula  = ScoreFormula(unit.score_formula)  if unit and unit.score_formula  else ScoreFormula.STANDARD
    v_policy = ViolencePolicy(unit.violence_policy) if unit and unit.violence_policy else ViolencePolicy.STANDARD

    subjects = [
        SubjectInput(
            subject_area=g.subject_area or "기타",
            subject_name=g.subject_name,
            grade=g.grade or 9,
            credit_unit=g.credit_unit or 1,
            subject_type=g.subject_type or "일반",
            school_year=g.school_year,
            achievement=g.achievement,
        )
        for g in grades
    ]

    from app.engines.scoring_engine import ApplicantInput, score_one
    inp = ApplicantInput(
        applicant_id=ap.id, exam_no=exam_no, name=ap.name,
        department=unit.department if unit else "",
        formula=formula, violence_policy=v_policy,
        subjects=subjects, violence_code=ap.violence_code or 0,
    )
    out = score_one(inp)

    selected_names = {
        (s.subject_name, s.school_year) for s in out.selected_subjects
    }

    return {
        "exam_no": exam_no,
        "name": ap.name,
        "total_subjects": len(grades),
        "selected_count": len(out.selected_subjects),
        "career_count":   out.career_subject_count,
        "avg_grade":      out.avg_grade,
        "subject_score":  out.subject_score,
        "max_score":      out.max_score,
        "is_excluded":    out.is_excluded,
        "subjects": [
            {
                "subject_name": g.subject_name,
                "subject_area": g.subject_area,
                "subject_type": g.subject_type,
                "grade":        g.grade,
                "credit_unit":  g.credit_unit,
                "school_year":  g.school_year,
                "semester":     g.semester,
                "achievement":  g.achievement,
                "is_selected":  (g.subject_name, g.school_year) in selected_names,
            }
            for g in grades
        ],
    }


@router.post("/calc-all", summary="전체 교과점수 일괄 산출")
async def calc_all(
    plan_id: int,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_roles(current_user, ["ADMIN", "SUPER_ADMIN"])
    task_id = f"calc_{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}"
    _tasks[task_id] = {"status": "QUEUED", "progress": 0}
    background_tasks.add_task(_run_calc_all, task_id, plan_id)
    return {"task_id": task_id, "message": "교과점수 일괄 산출 시작"}


async def _run_calc_all(task_id: str, plan_id: int):
    async with AsyncSessionLocal() as db:
        try:
            from sqlalchemy.orm import selectinload
            result = await db.execute(
                select(Applicant)
                .where(Applicant.plan_id == plan_id, Applicant.deleted_at.is_(None))
                .options(selectinload(Applicant.subject_grades), selectinload(Applicant.unit))
            )
            applicants = result.scalars().all()
            total = len(applicants)

            for i, ap in enumerate(applicants):
                formula  = ScoreFormula(ap.unit.score_formula)   if ap.unit and ap.unit.score_formula   else ScoreFormula.STANDARD
                v_policy = ViolencePolicy(ap.unit.violence_policy) if ap.unit and ap.unit.violence_policy else ViolencePolicy.STANDARD

                subjects = [
                    SubjectInput(
                        subject_area=g.subject_area or "기타",
                        subject_name=g.subject_name,
                        grade=g.grade or 9,
                        credit_unit=g.credit_unit or 1,
                        subject_type=g.subject_type or "일반",
                        school_year=g.school_year,
                        achievement=g.achievement,
                    )
                    for g in ap.subject_grades
                ]

                inp = ApplicantInput(
                    applicant_id=ap.id, exam_no=ap.exam_no, name=ap.name,
                    department=ap.unit.department if ap.unit else "",
                    formula=formula, violence_policy=v_policy,
                    subjects=subjects, violence_code=ap.violence_code or 0,
                )
                out = score_one(inp)

                sr_res = await db.execute(
                    select(ScoringResult).where(ScoringResult.applicant_id == ap.id)
                )
                sr = sr_res.scalar_one_or_none()
                if sr is None:
                    sr = ScoringResult(applicant_id=ap.id)
                    db.add(sr)

                sr.avg_grade      = out.avg_grade
                sr.subject_score  = out.subject_score
                sr.max_score      = out.max_score
                sr.is_excluded    = out.is_excluded
                sr.violence_penalty = out.violence_penalty
                sr.total_score    = out.total_score
                sr.calculated_at  = datetime.now(timezone.utc)

                if i % 100 == 0:
                    _tasks[task_id]["progress"] = round(i / total * 100)
                    await db.flush()

            await db.commit()
            _tasks[task_id] = {"status": "DONE", "progress": 100,
                                "message": f"{total}명 교과점수 산출 완료"}
        except Exception as e:
            await db.rollback()
            _tasks[task_id] = {"status": "FAILED", "message": str(e)}


@router.post("/behavior-check", summary="학교폭력 이력 조회")
async def behavior_check(
    plan_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Applicant).where(
            Applicant.plan_id == plan_id,
            Applicant.violence_code > 0,
        )
    )
    applicants = result.scalars().all()
    VIOLATION_DESC = {
        1:"서면사과",2:"접촉금지",3:"학교봉사",4:"사회봉사",
        5:"심리치료",6:"출석정지",7:"학급교체",8:"전학",9:"퇴학처분"
    }
    return {
        "total": len(applicants),
        "excluded": sum(1 for a in applicants if a.violence_code == 9),
        "list": [
            {
                "exam_no": a.exam_no,
                "name": a.name,
                "violence_code": a.violence_code,
                "description": VIOLATION_DESC.get(a.violence_code, f"{a.violence_code}호"),
                "will_exclude": a.violence_code == 9,
            }
            for a in applicants
        ],
    }
