"""
app/api/v1/suneung.py
──────────────────────
수능 성적 파일 업로드 + 파싱 + 저장 + 수능최저 판정
"""
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db, AsyncSessionLocal
from app.core.deps import get_current_user, require_roles
from app.models.user import User
from app.models.admission import Applicant, RecruitmentUnit
from app.engines.parsers import parse_suneung_file, check_min_rule

router = APIRouter(prefix="/suneung", tags=["수능 성적"])

_tasks: dict[str, dict] = {}


@router.post("/upload", summary="수능 성적 텍스트 파일 업로드")
async def upload_suneung(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    plan_id: int = Form(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_roles(current_user, ["ADMIN", "SUPER_ADMIN"])

    raw = await file.read()
    try:
        content = raw.decode("euc-kr")
    except UnicodeDecodeError:
        try:
            content = raw.decode("utf-8")
        except:
            raise HTTPException(422, "EUC-KR 또는 UTF-8 인코딩만 지원합니다")

    parsed = parse_suneung_file(content)
    ok     = [p for p in parsed if not p.get("error")]
    errors = [p for p in parsed if p.get("error")]

    task_id = f"sun_{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}"
    _tasks[task_id] = {"status": "QUEUED", "total": len(ok), "saved": 0}

    background_tasks.add_task(_save_suneung, task_id, plan_id, ok)

    return {
        "task_id": task_id,
        "total":   len(parsed),
        "ok":      len(ok),
        "errors":  len(errors),
        "error_samples": [
            {"line": e["raw"][:60], "message": e.get("message")}
            for e in errors[:5]
        ],
    }


async def _save_suneung(task_id: str, plan_id: int, records: list[dict]):
    async with AsyncSessionLocal() as db:
        try:
            for i, rec in enumerate(records):
                await db.execute(text("""
                    INSERT INTO suneung_scores (
                        exam_no, plan_id,
                        korean_std, korean_pct, korean_grade, korean_elec,
                        math_std, math_pct, math_grade, math_elec,
                        english_grade, history_grade,
                        exp1_code, exp1_std, exp1_pct, exp1_grade,
                        exp2_code, exp2_std, exp2_pct, exp2_grade,
                        sec_code, sec_pct, sec_grade,
                        created_at
                    ) VALUES (
                        :exam_no,:plan_id,
                        :korean_std,:korean_pct,:korean_grade,:korean_elec,
                        :math_std,:math_pct,:math_grade,:math_elec,
                        :english_grade,:history_grade,
                        :exp1_code,:exp1_std,:exp1_pct,:exp1_grade,
                        :exp2_code,:exp2_std,:exp2_pct,:exp2_grade,
                        :sec_code,:sec_pct,:sec_grade,
                        NOW()
                    )
                    ON CONFLICT (exam_no, plan_id) DO UPDATE SET
                        korean_grade  = EXCLUDED.korean_grade,
                        math_grade    = EXCLUDED.math_grade,
                        english_grade = EXCLUDED.english_grade,
                        history_grade = EXCLUDED.history_grade,
                        exp1_grade    = EXCLUDED.exp1_grade,
                        exp2_grade    = EXCLUDED.exp2_grade
                """), {
                    "exam_no": rec["exam_no"], "plan_id": plan_id,
                    "korean_std":    rec["korean"]["std"],
                    "korean_pct":    rec["korean"]["percentile"],
                    "korean_grade":  rec["korean"]["grade"],
                    "korean_elec":   rec["korean"]["elective"],
                    "math_std":      rec["math"]["std"],
                    "math_pct":      rec["math"]["percentile"],
                    "math_grade":    rec["math"]["grade"],
                    "math_elec":     rec["math"]["elective"],
                    "english_grade": rec["english"]["grade"],
                    "history_grade": rec["history"]["grade"],
                    "exp1_code":     rec["explore1"]["code"],
                    "exp1_std":      rec["explore1"]["std"],
                    "exp1_pct":      rec["explore1"]["percentile"],
                    "exp1_grade":    rec["explore1"]["grade"],
                    "exp2_code":     rec["explore2"]["code"],
                    "exp2_std":      rec["explore2"]["std"],
                    "exp2_pct":      rec["explore2"]["percentile"],
                    "exp2_grade":    rec["explore2"]["grade"],
                    "sec_code":      rec["second_foreign"]["code"],
                    "sec_pct":       rec["second_foreign"]["percentile"],
                    "sec_grade":     rec["second_foreign"]["grade"],
                })
                if i % 200 == 0:
                    _tasks[task_id]["saved"] = i
                    await db.flush()

            await db.commit()
            _tasks[task_id] = {"status": "DONE", "saved": len(records), "total": len(records)}

        except Exception as e:
            await db.rollback()
            _tasks[task_id] = {"status": "FAILED", "message": str(e)}


@router.get("/upload-status/{task_id}")
async def suneung_status(task_id: str, current_user: User = Depends(get_current_user)):
    return _tasks.get(task_id, {"status": "NOT_FOUND"})


@router.post("/check-min", summary="수능최저 충족 일괄 판정")
async def check_minimum(
    plan_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """모집단위 수능최저 기준 × 수험생 성적 비교 → pass/fail 업데이트"""
    result = await db.execute(text("""
        SELECT a.id, a.exam_no,
               ss.korean_grade, ss.math_grade, ss.english_grade,
               ss.history_grade, ss.exp1_grade, ss.exp2_grade,
               ru.suneung_rule, ru.suneung_apply
        FROM applicants a
        JOIN suneung_scores    ss ON ss.exam_no = a.exam_no AND ss.plan_id = a.plan_id
        JOIN recruitment_units ru ON ru.id = a.unit_id
        WHERE a.plan_id = :pid AND a.deleted_at IS NULL
          AND ru.suneung_apply = true
    """), {"pid": plan_id})
    rows = result.fetchall()

    satisfied = 0
    failed    = 0
    failed_ids = []

    for row in rows:
        grades = {
            "국어":   row.korean_grade,
            "수학":   row.math_grade,
            "영어":   row.english_grade,
            "한국사": row.history_grade,
            "탐구1":  row.exp1_grade,
            "탐구2":  row.exp2_grade,
        }
        ok = check_min_rule(row.suneung_rule or "", grades)
        if ok:
            satisfied += 1
        else:
            failed += 1
            failed_ids.append(row.id)

    # 미충족자 scoring_results.suneung_satisfied = false 업데이트
    if failed_ids:
        await db.execute(text("""
            UPDATE scoring_results
            SET suneung_satisfied = false
            WHERE applicant_id = ANY(:ids)
        """), {"ids": failed_ids})
        await db.commit()

    return {
        "plan_id":   plan_id,
        "checked":   len(rows),
        "satisfied": satisfied,
        "failed":    failed,
    }


@router.get("/{exam_no}", summary="수험생 수능 성적 조회")
async def get_suneung(
    exam_no: str,
    plan_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    row = await db.execute(
        text("SELECT * FROM suneung_scores WHERE exam_no=:e AND plan_id=:p"),
        {"e": exam_no, "p": plan_id}
    )
    r = row.fetchone()
    if not r:
        raise HTTPException(404, "수능 성적이 없습니다")
    return dict(r._mapping)
