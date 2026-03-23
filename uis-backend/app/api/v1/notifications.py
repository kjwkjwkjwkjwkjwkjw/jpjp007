"""
app/api/v1/notifications.py
─────────────────────────────
합격통보 / 미납안내 / 충원통보 알림 API
"""
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user, require_roles
from app.core.security import decrypt_pii
from app.models.user import User
from app.models.admission import Applicant, Registration, ScoringResult, PassStatus
from app.utils.notifications import (
    NotifyTarget, notify_pass_results, notify_unpaid
)

router = APIRouter(prefix="/notifications", tags=["알림"])


class NotifyPassReq(BaseModel):
    plan_id:     int
    channel:     str = "email"  # email | sms | both
    pass_statuses: list[str] = ["PASS", "PASS_UPGRADE"]
    school_name: Optional[str] = None
    year:        Optional[str] = None
    adm_type:    Optional[str] = None


class NotifyUnpaidReq(BaseModel):
    plan_id:  int
    due_date: str   # 예: "2026-02-05"
    channel:  str = "email"
    school_name: Optional[str] = None


@router.post("/pass-results", summary="합격 결과 일괄 통보")
async def notify_pass(
    body: NotifyPassReq,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_roles(current_user, ["ADMIN", "SUPER_ADMIN"])

    # 합격자 목록 조회
    result = await db.execute(text("""
        SELECT a.exam_no, a.name, a.contact_enc,
               sr.pass_status, sr.reserve_no, ru.department
        FROM applicants a
        JOIN scoring_results sr ON sr.applicant_id = a.id
        LEFT JOIN recruitment_units ru ON ru.id = a.unit_id
        WHERE a.plan_id = :pid AND a.deleted_at IS NULL
          AND sr.pass_status = ANY(:statuses)
    """), {"pid": body.plan_id, "statuses": body.pass_statuses})
    rows = result.fetchall()

    if not rows:
        raise HTTPException(404, "발송 대상이 없습니다")

    targets = []
    for row in rows:
        contact = decrypt_pii(row.contact_enc) if row.contact_enc else None
        email   = contact if contact and "@" in contact else None
        phone   = contact if contact and not "@" in contact else None

        targets.append(NotifyTarget(
            exam_no    = row.exam_no,
            name       = row.name,
            email      = email,
            phone      = phone,
            department = row.department or "",
            pass_status= row.pass_status,
            reserve_no = row.reserve_no,
        ))

    # 알림 발송
    plan_res = await db.execute(text(
        "SELECT name FROM admission_plans WHERE id=:id"
    ), {"id": body.plan_id})
    plan_row = plan_res.fetchone()
    adm_type = body.adm_type or (plan_row.name if plan_row else "수시모집")

    result_data = await notify_pass_results(
        targets     = targets,
        year        = body.year or "2026",
        adm_type    = adm_type,
        school_name = body.school_name or current_user.school_code,
        channel     = body.channel,
    )

    # 발송 이력 저장
    await db.execute(text("""
        INSERT INTO upload_logs (school_code, upload_type, filename, plan_id,
                                  total_count, ok_count, error_count, uploaded_by, status)
        VALUES (:sc, 'NOTIFY_PASS', :fn, :pid, :total, :ok, :err, :uid, 'DONE')
    """), {
        "sc": current_user.school_code,
        "fn": f"합격통보_{datetime.now().strftime('%Y%m%d_%H%M%S')}",
        "pid": body.plan_id,
        "total": result_data["total"],
        "ok": result_data["success"],
        "err": result_data["failed"],
        "uid": current_user.id,
    })
    await db.commit()

    return result_data


@router.post("/unpaid", summary="등록금 미납자 안내 발송")
async def notify_unpaid_fee(
    body: NotifyUnpaidReq,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_roles(current_user, ["ADMIN", "SUPER_ADMIN"])

    # 미납자 조회 (합격자 중 FEE_PAID 미만)
    result = await db.execute(text("""
        SELECT a.exam_no, a.name, a.contact_enc, ru.department,
               va.due_amount
        FROM applicants a
        JOIN scoring_results sr ON sr.applicant_id = a.id
        LEFT JOIN registrations  r  ON r.applicant_id = a.id
        LEFT JOIN recruitment_units ru ON ru.id = a.unit_id
        LEFT JOIN virtual_accounts va ON va.applicant_id = a.id
        WHERE a.plan_id = :pid AND a.deleted_at IS NULL
          AND sr.pass_status IN ('PASS','PASS_UPGRADE')
          AND (r.reg_status IS NULL OR r.reg_status NOT IN ('FEE_PAID','FINAL','CANCEL_REQ','REFUNDED'))
    """), {"pid": body.plan_id})
    rows = result.fetchall()

    if not rows:
        return {"message": "미납자가 없습니다", "total": 0, "success": 0}

    targets    = []
    amount_map = {}

    for row in rows:
        contact = decrypt_pii(row.contact_enc) if row.contact_enc else None
        email   = contact if contact and "@" in contact else None
        phone   = contact if contact and not "@" in contact else None

        targets.append(NotifyTarget(
            exam_no=row.exam_no, name=row.name,
            email=email, phone=phone,
            department=row.department or "",
            pass_status="PASS",
        ))
        amount_map[row.exam_no] = row.due_amount or 0

    result_data = await notify_unpaid(
        targets     = targets,
        due_date    = body.due_date,
        amount_map  = amount_map,
        school_name = body.school_name or current_user.school_code,
        channel     = body.channel,
    )

    return {**result_data, "unpaid_count": len(targets), "due_date": body.due_date}


@router.get("/history/{plan_id}", summary="알림 발송 이력")
async def notify_history(
    plan_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(text("""
        SELECT upload_type, filename, total_count, ok_count, error_count, uploaded_at, status
        FROM upload_logs
        WHERE plan_id=:pid AND upload_type LIKE 'NOTIFY%'
        ORDER BY uploaded_at DESC LIMIT 50
    """), {"pid": plan_id})
    return [dict(r._mapping) for r in result.fetchall()]
