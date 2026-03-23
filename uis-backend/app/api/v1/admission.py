"""
app/api/v1/admission.py
───────────────────────
모집요강 & 모집단위 API
GET/POST/PUT/DELETE /api/v1/admission/plans
GET/POST/PUT/DELETE /api/v1/admission/units
"""
from typing import Annotated, List, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, Query, UploadFile, status
from pydantic import BaseModel, Field
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.deps import AdminUser, CurrentUser, StaffUser, get_current_user
from app.models.admission import AdmissionPlan, JeonhyungType, RecruitmentUnit, ScoreFormula, ViolencePolicy
from app.core.config import settings

router = APIRouter(prefix="/admission", tags=["모집요강"])


# ─────────────────────────────────────────────
# 스키마
# ─────────────────────────────────────────────

class PlanCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    year: int = Field(..., ge=2020, le=2030)
    plan_type: str = "수시"

class PlanResponse(BaseModel):
    id: int
    school_code: str
    year: int
    name: str
    plan_type: str
    is_published: bool
    model_config = {"from_attributes": True}


class UnitCreate(BaseModel):
    plan_id: int
    college: str
    department: str
    quota_inner: int = Field(0, ge=0)
    quota_outer: int = Field(0, ge=0)
    score_formula: str = "standard"
    suneung_apply: bool = False
    suneung_rule: Optional[str] = None
    violence_policy: str = "standard"

class UnitUpdate(BaseModel):
    quota_inner: Optional[int] = None
    quota_outer: Optional[int] = None
    score_formula: Optional[str] = None
    suneung_apply: Optional[bool] = None
    suneung_rule: Optional[str] = None

class UnitResponse(BaseModel):
    id: int
    plan_id: int
    college: str
    department: str
    quota_inner: int
    quota_outer: int
    score_formula: str
    suneung_apply: bool
    suneung_rule: Optional[str]
    model_config = {"from_attributes": True}


class JeonhyungCreate(BaseModel):
    plan_id: int
    name: str
    category: str
    target: str = "정원내"
    total_score: int = 1000
    has_attendance: bool = False
    elements: list = []
    tiebreak_rules: list = []

class JeonhyungResponse(BaseModel):
    id: int
    plan_id: int
    name: str
    category: str
    target: str
    total_score: int
    has_attendance: bool
    elements: list
    tiebreak_rules: list
    is_active: bool
    model_config = {"from_attributes": True}


# ─────────────────────────────────────────────
# 모집요강 CRUD
# ─────────────────────────────────────────────

@router.get("/plans", response_model=List[PlanResponse], summary="모집요강 목록")
async def list_plans(
    current_user: StaffUser,
    db: Annotated[AsyncSession, Depends(get_db)],
    year: Optional[int] = Query(None),
):
    """학교별 모집요강 목록 조회"""
    q = select(AdmissionPlan).where(
        AdmissionPlan.school_code == current_user.school_code,
        AdmissionPlan.deleted_at.is_(None),
    )
    if year:
        q = q.where(AdmissionPlan.year == year)
    q = q.order_by(AdmissionPlan.year.desc())
    result = await db.execute(q)
    return result.scalars().all()


@router.post("/plans", response_model=PlanResponse, status_code=status.HTTP_201_CREATED, summary="모집요강 생성")
async def create_plan(
    body: PlanCreate,
    current_user: AdminUser,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """새 모집요강 생성"""
    # 중복 확인
    existing = await db.execute(
        select(AdmissionPlan).where(
            AdmissionPlan.school_code == current_user.school_code,
            AdmissionPlan.year == body.year,
            AdmissionPlan.plan_type == body.plan_type,
            AdmissionPlan.deleted_at.is_(None),
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"{body.year}학년도 {body.plan_type} 모집요강이 이미 존재합니다",
        )

    plan = AdmissionPlan(
        school_code=current_user.school_code,
        year=body.year,
        name=body.name,
        plan_type=body.plan_type,
    )
    db.add(plan)
    await db.flush()
    return plan


@router.get("/plans/{plan_id}", response_model=PlanResponse, summary="모집요강 상세")
async def get_plan(
    plan_id: int,
    current_user: StaffUser,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    result = await db.execute(
        select(AdmissionPlan).where(
            AdmissionPlan.id == plan_id,
            AdmissionPlan.school_code == current_user.school_code,
            AdmissionPlan.deleted_at.is_(None),
        )
    )
    plan = result.scalar_one_or_none()
    if not plan:
        raise HTTPException(status_code=404, detail="모집요강을 찾을 수 없습니다")
    return plan


@router.post("/plans/{plan_id}/publish", summary="모집요강 발표")
async def publish_plan(
    plan_id: int,
    current_user: AdminUser,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """모집요강 공개 발표 처리"""
    from datetime import datetime, timezone
    from sqlalchemy import update
    await db.execute(
        update(AdmissionPlan)
        .where(AdmissionPlan.id == plan_id)
        .values(is_published=True, published_at=datetime.now(timezone.utc))
    )
    return {"success": True, "message": "모집요강이 발표되었습니다"}


# ─────────────────────────────────────────────
# 모집단위 CRUD
# ─────────────────────────────────────────────

@router.get("/plans/{plan_id}/units", response_model=List[UnitResponse], summary="모집단위 목록")
async def list_units(
    plan_id: int,
    current_user: StaffUser,
    db: Annotated[AsyncSession, Depends(get_db)],
    college: Optional[str] = Query(None),
):
    """모집단위 목록 (단과대학 필터 지원)"""
    q = select(RecruitmentUnit).where(RecruitmentUnit.plan_id == plan_id)
    if college:
        q = q.where(RecruitmentUnit.college == college)
    q = q.order_by(RecruitmentUnit.college, RecruitmentUnit.department)
    result = await db.execute(q)
    return result.scalars().all()


@router.post("/units", response_model=UnitResponse, status_code=201, summary="모집단위 추가")
async def create_unit(
    body: UnitCreate,
    current_user: AdminUser,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    unit = RecruitmentUnit(**body.model_dump())
    db.add(unit)
    await db.flush()
    return unit


@router.put("/units/{unit_id}", response_model=UnitResponse, summary="모집단위 수정")
async def update_unit(
    unit_id: int,
    body: UnitUpdate,
    current_user: AdminUser,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """정원, 점수산출식, 수능최저 수정"""
    result = await db.execute(select(RecruitmentUnit).where(RecruitmentUnit.id == unit_id))
    unit = result.scalar_one_or_none()
    if not unit:
        raise HTTPException(status_code=404, detail="모집단위를 찾을 수 없습니다")

    update_data = body.model_dump(exclude_none=True)
    for field, value in update_data.items():
        setattr(unit, field, value)
    return unit


@router.delete("/units/{unit_id}", status_code=204, summary="모집단위 삭제")
async def delete_unit(
    unit_id: int,
    current_user: AdminUser,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    result = await db.execute(select(RecruitmentUnit).where(RecruitmentUnit.id == unit_id))
    unit = result.scalar_one_or_none()
    if not unit:
        raise HTTPException(status_code=404, detail="모집단위를 찾을 수 없습니다")
    await db.delete(unit)


# ─────────────────────────────────────────────
# 전형 유형 CRUD
# ─────────────────────────────────────────────

@router.get("/plans/{plan_id}/jeonhyung", response_model=List[JeonhyungResponse], summary="전형 목록")
async def list_jeonhyung(
    plan_id: int,
    current_user: StaffUser,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    result = await db.execute(
        select(JeonhyungType)
        .where(JeonhyungType.plan_id == plan_id)
        .order_by(JeonhyungType.id)
    )
    return result.scalars().all()


@router.post("/jeonhyung", response_model=JeonhyungResponse, status_code=201, summary="전형 추가")
async def create_jeonhyung(
    body: JeonhyungCreate,
    current_user: AdminUser,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    jeonhyung = JeonhyungType(**body.model_dump())
    db.add(jeonhyung)
    await db.flush()
    return jeonhyung


@router.get("/summary/{plan_id}", summary="모집요강 요약 통계")
async def get_plan_summary(
    plan_id: int,
    current_user: StaffUser,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """정원 합계, 전형 수 등 요약 정보"""
    units_result = await db.execute(
        select(
            func.count(RecruitmentUnit.id).label("unit_count"),
            func.sum(RecruitmentUnit.quota_inner).label("total_inner"),
            func.sum(RecruitmentUnit.quota_outer).label("total_outer"),
        ).where(RecruitmentUnit.plan_id == plan_id)
    )
    row = units_result.one()

    jeonhyung_result = await db.execute(
        select(func.count(JeonhyungType.id)).where(JeonhyungType.plan_id == plan_id)
    )

    return {
        "plan_id": plan_id,
        "unit_count": row.unit_count or 0,
        "total_inner": int(row.total_inner or 0),
        "total_outer": int(row.total_outer or 0),
        "total": int((row.total_inner or 0) + (row.total_outer or 0)),
        "jeonhyung_count": jeonhyung_result.scalar() or 0,
    }


# ─────────────────────────────────────────────
# 수험생 (원서) CRUD
# ─────────────────────────────────────────────

from app.models.admission import Applicant, SubjectGrade

class ApplicantCreate(BaseModel):
    exam_no:      str
    name:         str
    unit_id:      Optional[int] = None
    jeonhyung_id: Optional[int] = None
    violence_code: int = 0
    absence_days:  int = 0
    source_type:   str = "MANUAL"

class ApplicantUpdate(BaseModel):
    unit_id:       Optional[int] = None
    jeonhyung_id:  Optional[int] = None
    violence_code: Optional[int] = None
    absence_days:  Optional[int] = None

class ApplicantResponse(BaseModel):
    id:            int
    exam_no:       str
    name:          str
    unit_id:       Optional[int]
    jeonhyung_id:  Optional[int]
    violence_code: int
    absence_days:  int
    apply_status:  str
    class Config: from_attributes = True


@router.get("/plans/{plan_id}/applicants", summary="수험생 목록")
async def list_applicants(
    plan_id: int,
    dept: Optional[str]   = Query(None),
    name:  Optional[str]   = Query(None),
    page:  int = Query(1, ge=1),
    size:  int = Query(50, le=500),
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user),
):
    from sqlalchemy import func as sqlfunc
    q = select(Applicant).where(
        Applicant.plan_id == plan_id,
        Applicant.deleted_at.is_(None),
    )
    if name: q = q.where(Applicant.name.ilike(f"%{name}%"))
    if dept:
        from app.models.admission import RecruitmentUnit
        q = q.join(RecruitmentUnit, Applicant.unit_id == RecruitmentUnit.id)
        q = q.where(RecruitmentUnit.department.ilike(f"%{dept}%"))
    total_q  = select(sqlfunc.count()).select_from(q.subquery())
    total    = await db.scalar(total_q) or 0
    q        = q.order_by(Applicant.exam_no).offset((page-1)*size).limit(size)
    result   = await db.execute(q)
    items    = result.scalars().all()
    return {
        "total": total, "page": page, "size": size,
        "items": [{"id":a.id,"exam_no":a.exam_no,"name":a.name,
                   "unit_id":a.unit_id,"violence_code":a.violence_code,
                   "apply_status":a.apply_status,"absence_days":a.absence_days}
                  for a in items]
    }


@router.get("/plans/{plan_id}/applicants/{applicant_id}", summary="수험생 상세")
async def get_applicant(
    plan_id: int, applicant_id: int,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user),
):
    from sqlalchemy.orm import selectinload
    r = await db.execute(
        select(Applicant)
        .where(Applicant.id==applicant_id, Applicant.plan_id==plan_id, Applicant.deleted_at.is_(None))
        .options(selectinload(Applicant.subject_grades))
    )
    ap = r.scalar_one_or_none()
    if not ap: raise HTTPException(404, "수험생을 찾을 수 없습니다")
    return {
        "id": ap.id, "exam_no": ap.exam_no, "name": ap.name,
        "unit_id": ap.unit_id, "jeonhyung_id": ap.jeonhyung_id,
        "violence_code": ap.violence_code, "absence_days": ap.absence_days,
        "apply_status": ap.apply_status,
        "subject_count": len(ap.subject_grades),
    }


@router.post("/plans/{plan_id}/applicants", status_code=201, summary="수험생 등록")
async def create_applicant(
    plan_id: int,
    body: ApplicantCreate,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user),
):
    # 중복 확인
    exists = await db.execute(
        select(Applicant).where(Applicant.exam_no==body.exam_no, Applicant.plan_id==plan_id)
    )
    if exists.scalar_one_or_none():
        raise HTTPException(409, f"수험번호 {body.exam_no} 이미 등록되어 있습니다")

    ap = Applicant(
        school_code=current_user.school_code,
        plan_id=plan_id, **body.model_dump()
    )
    db.add(ap); await db.flush()
    return {"id": ap.id, "exam_no": ap.exam_no, "name": ap.name}


@router.put("/plans/{plan_id}/applicants/{applicant_id}", summary="수험생 수정")
async def update_applicant(
    plan_id: int, applicant_id: int,
    body: ApplicantUpdate,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user),
):
    r = await db.execute(
        select(Applicant).where(Applicant.id==applicant_id, Applicant.plan_id==plan_id)
    )
    ap = r.scalar_one_or_none()
    if not ap: raise HTTPException(404)
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(ap, k, v)
    return {"success": True}


@router.delete("/plans/{plan_id}/applicants/{applicant_id}", status_code=204, summary="수험생 삭제(소프트)")
async def delete_applicant(
    plan_id: int, applicant_id: int,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user),
):
    from datetime import datetime, timezone
    r = await db.execute(
        select(Applicant).where(Applicant.id==applicant_id, Applicant.plan_id==plan_id)
    )
    ap = r.scalar_one_or_none()
    if not ap: raise HTTPException(404)
    ap.deleted_at = datetime.now(timezone.utc)


@router.post("/plans/{plan_id}/applicants/bulk-upload", status_code=201, summary="수험생 엑셀 일괄 업로드")
async def bulk_upload_applicants(
    plan_id: int,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    overwrite: bool = Form(False),
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user),
):
    """엑셀/CSV 수험생 일괄 업로드"""
    if not file.filename.endswith((".xlsx",".xls",".csv")):
        raise HTTPException(400, "Excel 또는 CSV 파일만 지원합니다")
    content = await file.read()
    task_id = f"ap_{datetime.now().strftime('%Y%m%d%H%M%S')}"
    background_tasks.add_task(_process_bulk_upload, plan_id, content, file.filename, overwrite, current_user.school_code)
    return {"task_id": task_id, "file": file.filename, "message": "처리 중입니다"}


async def _process_bulk_upload(plan_id: int, content: bytes, filename: str, overwrite: bool, school_code: str):
    """엑셀 → 수험생 일괄 저장"""
    import io
    async with AsyncSessionLocal() as db:
        try:
            rows = []
            if filename.endswith(".csv"):
                import csv
                text_content = content.decode("utf-8-sig", errors="replace")
                reader = csv.DictReader(io.StringIO(text_content))
                rows = list(reader)
            else:
                import openpyxl
                wb = openpyxl.load_workbook(io.BytesIO(content), read_only=True)
                ws = wb.active
                headers = [str(c.value or "") for c in next(ws.iter_rows())]
                for row in ws.iter_rows(min_row=2, values_only=True):
                    rows.append(dict(zip(headers, row)))

            saved = 0
            for row in rows:
                exam_no = str(row.get("수험번호") or row.get("exam_no") or "").strip()
                name    = str(row.get("성명") or row.get("name") or "").strip()
                if not exam_no or not name:
                    continue

                exists = await db.execute(
                    select(Applicant).where(Applicant.exam_no==exam_no, Applicant.plan_id==plan_id)
                )
                ap = exists.scalar_one_or_none()
                if ap:
                    if overwrite:
                        ap.name = name
                    else:
                        continue
                else:
                    ap = Applicant(
                        school_code=school_code, plan_id=plan_id,
                        exam_no=exam_no, name=name,
                        source_type="EXCEL",
                        violence_code=int(row.get("학교폭력코드") or row.get("violence_code") or 0),
                        absence_days=int(row.get("결석일수") or row.get("absence_days") or 0),
                    )
                    db.add(ap)
                saved += 1

            await db.commit()
        except Exception as e:
            await db.rollback()


@router.get("/plans/{plan_id}/applicants/export", summary="수험생 목록 엑셀 다운로드")
async def export_applicants(
    plan_id: int,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user),
):
    """수험생 목록을 CSV로 반환"""
    from fastapi.responses import StreamingResponse as SR
    import csv, io
    result = await db.execute(
        select(Applicant).where(Applicant.plan_id==plan_id, Applicant.deleted_at.is_(None))
        .order_by(Applicant.exam_no)
    )
    aps = result.scalars().all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["수험번호","성명","학교폭력코드","결석일수","상태"])
    for a in aps:
        writer.writerow([a.exam_no, a.name, a.violence_code, a.absence_days, a.apply_status])

    output.seek(0)
    return SR(
        iter([("\ufeff"+output.getvalue()).encode("utf-8")]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=applicants_{plan_id}.csv"}
    )


# ─────────────────────────────────────────────
# 개인정보 암호화 적용 (수험생 CRUD 패치)
# ─────────────────────────────────────────────

from app.core.security import encrypt_pii, decrypt_pii, mask_name, mask_contact, mask_ssn

class ApplicantCreateWithPII(ApplicantCreate):
    """PII 포함 수험생 등록 (실제 운영 버전)"""
    ssn:        Optional[str] = None  # 주민번호 (암호화 저장)
    contact:    Optional[str] = None  # 연락처 (암호화 저장)
    address:    Optional[str] = None  # 주소 (암호화 저장)


@router.post("/plans/{plan_id}/applicants/secure", status_code=201, summary="수험생 보안 등록 (PII 암호화)")
async def create_applicant_secure(
    plan_id: int,
    body: ApplicantCreateWithPII,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user),
):
    """
    개인정보보호법 준수:
    - 성명, 연락처, 주민번호 → 서버측 AES 암호화 저장
    - 응답 시 마스킹 처리
    """
    exists = await db.execute(
        select(Applicant).where(Applicant.exam_no == body.exam_no, Applicant.plan_id == plan_id)
    )
    if exists.scalar_one_or_none():
        raise HTTPException(409, f"수험번호 {body.exam_no} 이미 등록")

    ap = Applicant(
        school_code  = current_user.school_code,
        plan_id      = plan_id,
        exam_no      = body.exam_no,
        name         = body.name,                          # 검색용 평문 (성명 마스킹으로 출력)
        name_enc     = encrypt_pii(body.name),             # 암호화 원본
        birth_date_enc = encrypt_pii(body.ssn or ""),
        contact_enc  = encrypt_pii(body.contact or ""),
        unit_id      = body.unit_id,
        jeonhyung_id = body.jeonhyung_id,
        violence_code= body.violence_code,
        absence_days = body.absence_days,
        source_type  = body.source_type,
    )
    db.add(ap)
    await db.flush()
    return {
        "id": ap.id,
        "exam_no": ap.exam_no,
        "name": mask_name(ap.name),  # 응답 시 마스킹
        "message": "등록 완료 (개인정보 암호화 저장됨)"
    }


@router.get("/plans/{plan_id}/applicants/{applicant_id}/pii", summary="수험생 PII 복호화 조회 (감사로그)")
async def get_applicant_pii(
    plan_id: int, applicant_id: int,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user),
):
    """개인정보 열람 — 감사 로그 자동 기록"""
    from app.core.deps import require_roles, log_audit
    require_roles(current_user, ["ADMIN", "SUPER_ADMIN"])

    r = await db.execute(
        select(Applicant).where(Applicant.id == applicant_id, Applicant.plan_id == plan_id)
    )
    ap = r.scalar_one_or_none()
    if not ap: raise HTTPException(404)

    # 감사 로그 기록 (개인정보보호법 §29: 접근 이력 관리)
    await log_audit(
        db, current_user,
        "PII_ACCESS", "applicants",
        resource_id=str(applicant_id),
        detail=f"수험생 PII 조회: {ap.exam_no}"
    )

    return {
        "id":          ap.id,
        "exam_no":     ap.exam_no,
        "name":        decrypt_pii(ap.name_enc) if ap.name_enc else ap.name,
        "ssn":         decrypt_pii(ap.birth_date_enc) if ap.birth_date_enc else None,
        "contact":     decrypt_pii(ap.contact_enc) if ap.contact_enc else None,
        "accessed_by": current_user.name,
        "accessed_at": datetime.now(timezone.utc).isoformat(),
    }
