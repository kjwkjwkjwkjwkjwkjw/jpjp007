"""
app/api/v1/registration.py
───────────────────────────
등록관리 + 장학금 + 등록금 CRUD API
"""
import csv, io
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db, AsyncSessionLocal
from app.core.deps import get_current_user, require_roles
from app.models.user import User
from app.models.admission import (
    Applicant, Registration, RegistrationStatus,
    RecruitmentUnit, ScoringResult, PassStatus
)

reg_router     = APIRouter(prefix="/registration", tags=["등록관리"])
sch_router     = APIRouter(prefix="/scholarship",  tags=["장학금"])
tuition_router = APIRouter(prefix="/tuition",      tags=["등록금"])
report_router  = APIRouter(prefix="/reports",      tags=["통계보고서"])


# ─────────────────────────── 스키마 ───────────────────────────

class DocConfirmReq(BaseModel):
    applicant_id: int

class FeeConfirmReq(BaseModel):
    applicant_id: int
    paid_amount:  int
    paid_at:      Optional[str] = None

class CancelReq(BaseModel):
    applicant_id: int
    reason:       str

class IssueStudentIdReq(BaseModel):
    plan_id:   int
    prefix:    str = "2026"
    start_no:  int = 1000
    pad_len:   int = 4

class ScholarshipEntryReq(BaseModel):
    applicant_id:  int
    category:      str
    name:          str
    amount:        int
    note:          Optional[str] = None

class TuitionCreateReq(BaseModel):
    school_code:   str
    plan_id:       int
    unit_id:       Optional[int] = None
    grade:         int = 1
    admission_fee: int = 500000
    tuition:       int
    misc_fee:      int = 0
    deposit:       int = 200000
    active:        str = "Y"


# ─────────────────────────── 등록관리 ───────────────────────────

async def _get_or_create_reg(db, applicant_id: int) -> Registration:
    res = await db.execute(select(Registration).where(Registration.applicant_id == applicant_id))
    reg = res.scalar_one_or_none()
    if not reg:
        reg = Registration(
            applicant_id=applicant_id,
            reg_status=RegistrationStatus.NOT_REGISTERED,
        )
        db.add(reg)
        await db.flush()
    return reg


@reg_router.post("/doc-confirm", summary="문서등록 확인")
async def confirm_doc(
    body: DocConfirmReq,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    reg = await _get_or_create_reg(db, body.applicant_id)
    reg.reg_status        = RegistrationStatus.DOC_DONE
    reg.doc_registered_at = datetime.now(timezone.utc)
    return {"success": True, "status": "DOC_DONE"}


@reg_router.post("/fee-confirm", summary="등록금 납부 확인 (개별)")
async def confirm_fee(
    body: FeeConfirmReq,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    reg = await _get_or_create_reg(db, body.applicant_id)
    reg.reg_status  = RegistrationStatus.FEE_PAID
    reg.fee_amount  = body.paid_amount
    reg.fee_paid_at = datetime.now(timezone.utc)
    return {"success": True, "status": "FEE_PAID"}


@reg_router.post("/fee-upload", summary="납부결과 파일 업로드")
async def upload_fee(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    plan_id: int = Form(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_roles(current_user, ["ADMIN", "SUPER_ADMIN"])
    content = (await file.read()).decode("euc-kr", errors="replace")
    rows    = list(csv.DictReader(io.StringIO(content)))
    background_tasks.add_task(_process_fee_upload, plan_id, rows)
    return {"queued": len(rows), "file": file.filename}


async def _process_fee_upload(plan_id: int, rows: list):
    async with AsyncSessionLocal() as db:
        for row in rows:
            exam_no = (row.get("수험번호") or row.get("exam_no") or "").strip()
            paid    = row.get("납부금액") or row.get("amount") or 0
            if not exam_no: continue
            res = await db.execute(
                select(Applicant).where(Applicant.exam_no == exam_no, Applicant.plan_id == plan_id)
            )
            ap = res.scalar_one_or_none()
            if not ap: continue
            reg = await _get_or_create_reg(db, ap.id)
            reg.reg_status  = RegistrationStatus.FEE_PAID
            reg.fee_amount  = int(str(paid).replace(",","").strip() or 0)
            reg.fee_paid_at = datetime.now(timezone.utc)
        await db.commit()


@reg_router.post("/final-confirm", summary="최종등록 확정")
async def confirm_final(
    body: DocConfirmReq,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_roles(current_user, ["ADMIN", "SUPER_ADMIN"])
    reg = await _get_or_create_reg(db, body.applicant_id)
    if reg.reg_status != RegistrationStatus.FEE_PAID:
        raise HTTPException(400, "등록금 납부 확인 후 최종등록이 가능합니다")
    reg.reg_status = RegistrationStatus.FINAL
    return {"success": True, "status": "FINAL"}


@reg_router.post("/cancel", summary="등록포기 접수")
async def cancel_registration(
    body: CancelReq,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    reg = await _get_or_create_reg(db, body.applicant_id)
    reg.reg_status           = RegistrationStatus.CANCEL_REQ
    reg.refund_reason        = body.reason
    reg.refund_requested_at  = datetime.now(timezone.utc)
    return {"success": True, "status": "CANCEL_REQ"}


@reg_router.post("/issue-student-id", summary="학번 일괄 부여")
async def issue_student_ids(
    body: IssueStudentIdReq,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_roles(current_user, ["ADMIN", "SUPER_ADMIN"])
    result = await db.execute(
        select(Registration, Applicant)
        .join(Applicant, Registration.applicant_id == Applicant.id)
        .where(
            Applicant.plan_id == body.plan_id,
            Registration.reg_status == RegistrationStatus.FINAL,
            Registration.student_id.is_(None),
        )
        .order_by(Applicant.id)
    )
    rows = result.all()
    issued = 0
    for i, (reg, ap) in enumerate(rows):
        seq = str(body.start_no + i).zfill(body.pad_len)
        reg.student_id = f"{body.prefix}{seq}"
        issued += 1
    return {"issued": issued, "prefix": body.prefix, "start_no": body.start_no}


@reg_router.get("/status", summary="등록 현황 조회")
async def get_reg_status(
    plan_id: int,
    dept: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(text("""
        SELECT ru.department,
               COUNT(a.id)                                                        AS total,
               COUNT(CASE WHEN r.reg_status IN ('DOC_DONE','FEE_PAID','FINAL') THEN 1 END) AS doc_done,
               COUNT(CASE WHEN r.reg_status IN ('FEE_PAID','FINAL')            THEN 1 END) AS fee_paid,
               COUNT(CASE WHEN r.reg_status = 'FINAL'                          THEN 1 END) AS final,
               COUNT(CASE WHEN r.reg_status IN ('CANCEL_REQ','REFUNDED')       THEN 1 END) AS cancelled,
               COALESCE(SUM(CASE WHEN r.reg_status IN ('FEE_PAID','FINAL') THEN r.fee_amount END),0) AS total_fee
        FROM applicants a
        LEFT JOIN registrations     r  ON r.applicant_id = a.id
        LEFT JOIN recruitment_units ru ON ru.id = a.unit_id
        JOIN  scoring_results       sr ON sr.applicant_id = a.id
        WHERE a.plan_id = :pid AND a.deleted_at IS NULL
          AND sr.pass_status IN ('PASS','PASS_UPGRADE')
          AND (:dept IS NULL OR ru.department = :dept)
        GROUP BY ru.department ORDER BY ru.department
    """), {"pid": plan_id, "dept": dept})
    return [dict(r._mapping) for r in result.fetchall()]


# ─────────────────────────── 장학금 ───────────────────────────

@sch_router.post("/upload", summary="국가장학금 파일 업로드")
async def upload_scholarship(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    plan_id: int = Form(...),
    category: str = Form("국가장학금"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_roles(current_user, ["ADMIN", "SUPER_ADMIN"])
    content = (await file.read()).decode("euc-kr", errors="replace")
    rows    = list(csv.DictReader(io.StringIO(content)))
    background_tasks.add_task(_save_scholarship_upload, plan_id, category, rows)
    return {"queued": len(rows), "category": category, "file": file.filename}


async def _save_scholarship_upload(plan_id: int, category: str, rows: list):
    async with AsyncSessionLocal() as db:
        for row in rows:
            exam_no = (row.get("수험번호") or row.get("exam_no") or "").strip()
            amount  = row.get("장학금액") or row.get("amount") or 0
            name    = row.get("장학금명") or row.get("name") or category
            if not exam_no: continue
            res = await db.execute(
                select(Applicant).where(Applicant.exam_no == exam_no, Applicant.plan_id == plan_id)
            )
            ap = res.scalar_one_or_none()
            if not ap: continue
            # 동일 카테고리 삭제 후 재저장
            await db.execute(text(
                "DELETE FROM student_scholarships WHERE applicant_id=:id AND category=:cat"
            ), {"id": ap.id, "cat": category})
            await db.execute(text("""
                INSERT INTO student_scholarships (applicant_id,category,name,amount,source,confirmed)
                VALUES (:aid,:cat,:name,:amt,'UPLOAD',false)
            """), {"aid": ap.id, "cat": category, "name": name,
                   "amt": int(str(amount).replace(",","").strip() or 0)})
        await db.commit()


@sch_router.post("/student/{applicant_id}", summary="학생별 장학금 저장")
async def save_scholarship(
    applicant_id: int,
    body: ScholarshipEntryReq,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await db.execute(text("""
        INSERT INTO student_scholarships (applicant_id,category,name,amount,note,source,confirmed)
        VALUES (:aid,:cat,:name,:amt,:note,'MANUAL',false)
    """), {"aid": applicant_id, "cat": body.category, "name": body.name,
           "amt": body.amount, "note": body.note})
    return {"success": True}


@sch_router.get("/calc-final/{applicant_id}", summary="실납부액 산출")
async def calc_final_fee(
    applicant_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ap_res = await db.execute(select(Applicant).where(Applicant.id == applicant_id))
    ap = ap_res.scalar_one_or_none()
    if not ap: raise HTTPException(404, "수험생 없음")

    tuition = await db.execute(text("""
        SELECT admission_fee, tuition, misc_fee, total_fee, deposit
        FROM tuition_settings WHERE unit_id=:uid AND active='Y' LIMIT 1
    """), {"uid": ap.unit_id})
    t = tuition.fetchone()
    if not t: raise HTTPException(404, "등록금 설정 없음 — 먼저 등록금을 설정하세요")

    sch_res = await db.execute(text("""
        SELECT COALESCE(SUM(amount),0) as total
        FROM student_scholarships WHERE applicant_id=:id
    """), {"id": applicant_id})
    sch_total = sch_res.scalar() or 0

    total_fee = t.total_fee or (t.admission_fee + t.tuition + t.misc_fee)
    deposit   = t.deposit or 0
    final_fee = max(0, total_fee - deposit - sch_total)

    return {
        "applicant_id":      applicant_id,
        "total_fee":         total_fee,
        "deposit":           deposit,
        "scholarship_total": sch_total,
        "final_fee":         final_fee,
        "is_full_covered":   final_fee == 0,
    }


@sch_router.get("/summary", summary="장학금 현황 통계")
async def scholarship_summary(
    plan_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(text("""
        SELECT ss.category,
               COUNT(DISTINCT ss.applicant_id) AS student_count,
               SUM(ss.amount)                  AS total_amount,
               ROUND(AVG(ss.amount))           AS avg_amount
        FROM student_scholarships ss
        JOIN applicants a ON a.id = ss.applicant_id
        WHERE a.plan_id = :pid
        GROUP BY ss.category ORDER BY total_amount DESC
    """), {"pid": plan_id})
    return [dict(r._mapping) for r in result.fetchall()]


# ─────────────────────────── 등록금 ───────────────────────────

@tuition_router.get("", summary="등록금 목록")
async def list_tuition(
    plan_id: int, school_code: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(text("""
        SELECT ts.*, ru.college, ru.department, ru.unit_code
        FROM tuition_settings ts
        LEFT JOIN recruitment_units ru ON ru.id = ts.unit_id
        WHERE ts.plan_id = :pid AND ts.school_code = :sc
        ORDER BY ru.college, ru.department
    """), {"pid": plan_id, "sc": school_code})
    return [dict(r._mapping) for r in result.fetchall()]


@tuition_router.post("", status_code=201, summary="등록금 생성")
async def create_tuition(
    body: TuitionCreateReq,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_roles(current_user, ["ADMIN", "SUPER_ADMIN"])
    total = (body.admission_fee or 0) + body.tuition + (body.misc_fee or 0)
    result = await db.execute(text("""
        INSERT INTO tuition_settings
            (school_code,plan_id,unit_id,grade,admission_fee,tuition,misc_fee,total_fee,deposit,active)
        VALUES (:sc,:pid,:uid,:g,:af,:t,:mf,:total,:dep,:act)
        RETURNING id
    """), {
        "sc": body.school_code, "pid": body.plan_id, "uid": body.unit_id,
        "g": body.grade, "af": body.admission_fee, "t": body.tuition,
        "mf": body.misc_fee, "total": total, "dep": body.deposit, "act": body.active,
    })
    new_id = result.scalar()
    return {"id": new_id, "total_fee": total}


@tuition_router.put("/{tuition_id}", summary="등록금 수정")
async def update_tuition(
    tuition_id: int,
    body: TuitionCreateReq,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_roles(current_user, ["ADMIN", "SUPER_ADMIN"])
    total = (body.admission_fee or 0) + body.tuition + (body.misc_fee or 0)
    await db.execute(text("""
        UPDATE tuition_settings
        SET admission_fee=:af, tuition=:t, misc_fee=:mf, total_fee=:total,
            deposit=:dep, active=:act, updated_at=NOW()
        WHERE id=:id
    """), {
        "id": tuition_id, "af": body.admission_fee, "t": body.tuition,
        "mf": body.misc_fee, "total": total, "dep": body.deposit, "act": body.active,
    })
    return {"success": True, "total_fee": total}


@tuition_router.post("/copy-from-prev", summary="전년도 등록금 복사")
async def copy_tuition(
    plan_id: int, school_code: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_roles(current_user, ["ADMIN", "SUPER_ADMIN"])
    # 현재 플랜 연도 조회
    plan = await db.execute(
        text("SELECT year, adm_type FROM admission_plans WHERE id=:id"), {"id": plan_id}
    )
    p = plan.fetchone()
    if not p: raise HTTPException(404, "모집 계획 없음")

    # 전년도 플랜 조회
    prev = await db.execute(text("""
        SELECT id FROM admission_plans
        WHERE school_code=:sc AND year=:y AND adm_type=:at LIMIT 1
    """), {"sc": school_code, "y": p.year - 1, "at": p.adm_type})
    prev_row = prev.fetchone()
    if not prev_row: raise HTTPException(404, "전년도 등록금 데이터 없음")

    # 복사
    result = await db.execute(text("""
        INSERT INTO tuition_settings
            (school_code,plan_id,unit_id,grade,admission_fee,tuition,misc_fee,total_fee,deposit,active)
        SELECT :sc,:pid,unit_id,grade,admission_fee,tuition,misc_fee,total_fee,deposit,active
        FROM tuition_settings WHERE plan_id=:prev_pid AND school_code=:sc
    """), {"sc": school_code, "pid": plan_id, "prev_pid": prev_row.id})
    return {"copied": result.rowcount}


# ─────────────────────────── 통계보고서 ───────────────────────────

@report_router.get("/competition", summary="경쟁률 현황")
async def competition_report(
    plan_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(text("""
        SELECT ru.college, ru.department, ru.unit_code,
               ru.quota_inner + COALESCE(ru.quota_outer,0)         AS total_quota,
               COUNT(a.id)                                          AS applicant_count,
               CASE WHEN (ru.quota_inner + COALESCE(ru.quota_outer,0)) > 0
                    THEN ROUND(COUNT(a.id)::numeric /
                               (ru.quota_inner + COALESCE(ru.quota_outer,0)), 2)
                    ELSE 0 END                                      AS competition_rate,
               MIN(CASE WHEN sr.pass_status='PASS' THEN sr.total_score END) AS pass_min_score,
               ROUND(AVG(CASE WHEN sr.pass_status='PASS' THEN sr.avg_grade END)::numeric, 3)
                                                                    AS pass_avg_grade
        FROM recruitment_units ru
        LEFT JOIN applicants a   ON a.unit_id = ru.id AND a.plan_id=:pid AND a.deleted_at IS NULL
        LEFT JOIN scoring_results sr ON sr.applicant_id = a.id
        WHERE ru.plan_id=:pid AND ru.active='Y'
        GROUP BY ru.college, ru.department, ru.unit_code, ru.quota_inner, ru.quota_outer
        ORDER BY competition_rate DESC
    """), {"pid": plan_id})
    return [dict(r._mapping) for r in result.fetchall()]


@report_router.get("/score-distribution", summary="점수 분포 통계")
async def score_distribution(
    plan_id: int, unit_id: Optional[int] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(text("""
        SELECT FLOOR(sr.total_score / 10) * 10 AS score_range_start,
               COUNT(*)                         AS count,
               ROUND(AVG(sr.avg_grade)::numeric,3) AS avg_grade
        FROM scoring_results sr
        JOIN applicants a ON a.id = sr.applicant_id
        WHERE a.plan_id=:pid AND sr.total_score IS NOT NULL AND a.deleted_at IS NULL
          AND (:uid IS NULL OR a.unit_id=:uid)
        GROUP BY FLOOR(sr.total_score / 10) * 10
        ORDER BY score_range_start DESC
    """), {"pid": plan_id, "uid": unit_id})
    return [dict(r._mapping) for r in result.fetchall()]


@report_router.get("/registration-summary", summary="등록 현황 통계")
async def registration_summary(
    plan_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(text("""
        SELECT r.reg_status,
               COUNT(*)                        AS count,
               SUM(COALESCE(r.fee_amount,0))   AS total_fee,
               COUNT(r.student_id)             AS with_student_id
        FROM registrations r
        JOIN applicants a ON a.id = r.applicant_id
        WHERE a.plan_id=:pid AND a.deleted_at IS NULL
        GROUP BY r.reg_status ORDER BY r.reg_status
    """), {"pid": plan_id})
    return [dict(r._mapping) for r in result.fetchall()]
