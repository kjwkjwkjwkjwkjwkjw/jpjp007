"""
app/api/v1/transfer.py
───────────────────────
학적이관 API
- 이관 대상 미리보기
- Excel/CSV/API 형식 이관 실행
- 이관 결과 확인
- 학번 부여 + 학사시스템 연동
"""
import io
import csv
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user, require_roles
from app.core.security import decrypt_pii
from app.models.user import User
from app.models.admission import Applicant, Registration, RegistrationStatus

router = APIRouter(prefix="/transfer", tags=["학적이관"])


class TransferConfig(BaseModel):
    plan_id:      int
    format:       str = "excel"   # excel | csv | api
    dept:         Optional[str] = None
    include_pii:  bool = False     # 주민번호 포함 여부 (SUPER_ADMIN만)
    api_endpoint: Optional[str] = None  # 학사시스템 URL


@router.get("/preview/{plan_id}", summary="이관 대상 미리보기")
async def transfer_preview(
    plan_id: int,
    dept: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(text("""
        SELECT a.exam_no, a.name, ru.college, ru.department,
               r.student_id, r.reg_status, r.fee_amount,
               a.birth_date_enc
        FROM applicants a
        JOIN registrations r      ON r.applicant_id = a.id
        LEFT JOIN recruitment_units ru ON ru.id = a.unit_id
        WHERE a.plan_id = :pid
          AND r.reg_status = 'FINAL'
          AND r.student_id IS NOT NULL
          AND a.deleted_at IS NULL
          AND (:dept IS NULL OR ru.department = :dept)
        ORDER BY ru.department, r.student_id
    """), {"pid": plan_id, "dept": dept})
    rows = result.fetchall()

    return {
        "count": len(rows),
        "items": [
            {
                "exam_no":    r.exam_no,
                "name":       r.name,
                "college":    r.college,
                "department": r.department,
                "student_id": r.student_id,
                "reg_status": r.reg_status,
                "fee_amount": r.fee_amount,
            }
            for r in rows
        ],
    }


@router.post("/execute", summary="학적 이관 실행")
async def execute_transfer(
    body: TransferConfig,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_roles(current_user, ["ADMIN", "SUPER_ADMIN"])

    if body.include_pii and current_user.role.value != "SUPER_ADMIN":
        raise HTTPException(403, "주민번호 포함 이관은 슈퍼관리자 권한이 필요합니다")

    # 이관 대상 조회
    result = await db.execute(text("""
        SELECT a.exam_no, a.name, a.name_enc, a.birth_date_enc, a.contact_enc,
               ru.college, ru.department, r.student_id, r.fee_amount,
               a.absence_days
        FROM applicants a
        JOIN registrations r      ON r.applicant_id = a.id
        LEFT JOIN recruitment_units ru ON ru.id = a.unit_id
        WHERE a.plan_id = :pid
          AND r.reg_status = 'FINAL'
          AND r.student_id IS NOT NULL
          AND a.deleted_at IS NULL
          AND (:dept IS NULL OR ru.department = :dept)
        ORDER BY ru.department, r.student_id
    """), {"pid": body.plan_id, "dept": body.dept})
    rows = result.fetchall()

    if not rows:
        raise HTTPException(404, "이관 대상이 없습니다")

    # 포맷별 처리
    if body.format == "csv":
        return _export_csv(rows, body.include_pii, current_user.school_code)

    elif body.format == "excel":
        return await _export_excel(rows, body.include_pii, body.plan_id, db)

    elif body.format == "api":
        return await _send_to_haksajeom(rows, body.api_endpoint, current_user)

    raise HTTPException(400, f"지원하지 않는 형식: {body.format}")


def _export_csv(rows, include_pii: bool, school_code: str) -> StreamingResponse:
    """학적 CSV 생성"""
    output = io.StringIO()
    writer = csv.writer(output)

    headers = ["학번", "이름", "단과대학", "학과", "학년", "등록금"]
    if include_pii:
        headers += ["주민번호", "연락처"]
    writer.writerow(headers)

    for r in rows:
        row_data = [
            r.student_id,
            decrypt_pii(r.name_enc) if r.name_enc else r.name,
            r.college or "",
            r.department or "",
            "1",
            str(r.fee_amount or 0),
        ]
        if include_pii:
            ssn     = decrypt_pii(r.birth_date_enc) if r.birth_date_enc else ""
            contact = decrypt_pii(r.contact_enc)    if r.contact_enc    else ""
            row_data += [ssn, contact]
        writer.writerow(row_data)

    output.seek(0)
    filename = f"transfer_{school_code}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
    return StreamingResponse(
        iter([("\ufeff" + output.getvalue()).encode("utf-8")]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


async def _export_excel(rows, include_pii: bool, plan_id: int, db) -> StreamingResponse:
    """학적 Excel 생성 (openpyxl)"""
    try:
        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "학적이관"

        # 헤더
        headers = ["학번", "이름", "단과대학", "학과", "학년", "등록금납부액"]
        if include_pii:
            headers += ["주민번호", "연락처"]

        for ci, h in enumerate(headers, 1):
            cell = ws.cell(row=1, column=ci, value=h)
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill(fill_type="solid", fgColor="1E40AF")
            cell.alignment = Alignment(horizontal="center")

        # 데이터
        for ri, r in enumerate(rows, 2):
            ws.cell(ri, 1, r.student_id)
            ws.cell(ri, 2, decrypt_pii(r.name_enc) if r.name_enc else r.name)
            ws.cell(ri, 3, r.college or "")
            ws.cell(ri, 4, r.department or "")
            ws.cell(ri, 5, 1)
            ws.cell(ri, 6, r.fee_amount or 0)
            if include_pii:
                ws.cell(ri, 7, decrypt_pii(r.birth_date_enc) if r.birth_date_enc else "")
                ws.cell(ri, 8, decrypt_pii(r.contact_enc) if r.contact_enc else "")

        # 열 너비
        for col in ws.columns:
            ws.column_dimensions[col[0].column_letter].width = 15

        output = io.BytesIO()
        wb.save(output)
        output.seek(0)

        filename = f"transfer_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
    except ImportError:
        # openpyxl 없으면 CSV로 폴백
        return _export_csv(rows, include_pii, "UIS")


async def _send_to_haksajeom(rows, api_endpoint: Optional[str], user) -> dict:
    """
    학사시스템 API 직접 전송
    endpoint 미설정 시 목 처리
    """
    if not api_endpoint:
        # 목 처리 (실제 학사시스템 미연동)
        return {
            "format":      "api",
            "total":       len(rows),
            "transferred": len(rows),
            "errors":      [],
            "message":     "학사시스템 API 엔드포인트를 설정하세요 (settings.HAKSAJEOM_URL)",
            "mock":        True,
        }

    import httpx
    transferred = []
    errors      = []

    async with httpx.AsyncClient(timeout=30) as client:
        for r in rows:
            try:
                payload = {
                    "student_id": r.student_id,
                    "name":       r.name,
                    "department": r.department,
                    "grade":      1,
                }
                resp = await client.post(api_endpoint, json=payload)
                if resp.status_code in (200, 201):
                    transferred.append(r.student_id)
                else:
                    errors.append({"student_id": r.student_id, "error": f"HTTP {resp.status_code}"})
            except Exception as e:
                errors.append({"student_id": r.student_id, "error": str(e)})

    return {
        "format":      "api",
        "total":       len(rows),
        "transferred": len(transferred),
        "errors":      errors,
    }


@router.get("/history/{plan_id}", summary="이관 이력")
async def transfer_history(
    plan_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(text("""
        SELECT upload_type, filename, total_count, ok_count, uploaded_at, status
        FROM upload_logs
        WHERE plan_id=:pid AND upload_type='TRANSFER'
        ORDER BY uploaded_at DESC LIMIT 30
    """), {"pid": plan_id})
    return [dict(r._mapping) for r in result.fetchall()]


@router.get("/stats/{plan_id}", summary="이관 통계")
async def transfer_stats(
    plan_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(text("""
        SELECT ru.college, ru.department,
               COUNT(r.student_id) FILTER (WHERE r.student_id IS NOT NULL) AS with_student_id,
               COUNT(*) FILTER (WHERE r.reg_status = 'FINAL') AS final_count
        FROM registrations r
        JOIN applicants a ON a.id = r.applicant_id
        LEFT JOIN recruitment_units ru ON ru.id = a.unit_id
        WHERE a.plan_id = :pid AND a.deleted_at IS NULL
          AND r.reg_status = 'FINAL'
        GROUP BY ru.college, ru.department
        ORDER BY ru.college, ru.department
    """), {"pid": plan_id})
    rows = result.fetchall()
    total_final = sum(r.final_count for r in rows)
    with_id     = sum(r.with_student_id for r in rows)
    return {
        "total_final":     total_final,
        "with_student_id": with_id,
        "pending":         total_final - with_id,
        "by_dept":         [dict(r._mapping) for r in rows],
    }
