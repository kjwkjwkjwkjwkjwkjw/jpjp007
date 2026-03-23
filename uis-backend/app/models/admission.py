"""
app/models/admission.py
───────────────────────
핵심 입학 관리 ORM 모델
(모집요강 / 모집단위 / 수험생 / 과목성적 / 사정결과 / 등록)
"""
import enum
from datetime import datetime

from sqlalchemy import (
    BigInteger, Boolean, DateTime, Enum, Float, ForeignKey,
    Integer, JSON, Numeric, SmallInteger, String, Text, func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


# ─────────────────────────────────────────────
# ENUM 정의
# ─────────────────────────────────────────────

class ApplyStatus(str, enum.Enum):
    SUBMITTED  = "SUBMITTED"
    CANCELLED  = "CANCELLED"
    DUPLICATE  = "DUPLICATE"


class PassStatus(str, enum.Enum):
    PASS         = "PASS"          # 최초합격
    RESERVE      = "RESERVE"       # 예비
    PASS_UPGRADE = "PASS_UPGRADE"  # 충원합격
    FAIL         = "FAIL"
    EXCLUDED     = "EXCLUDED"      # 사정제외


class RegistrationStatus(str, enum.Enum):
    NOT_REGISTERED = "NOT_REGISTERED"
    DOC_DONE       = "DOC_DONE"       # 문서등록 완료
    FEE_PAID       = "FEE_PAID"       # 등록금 납부
    FINAL          = "FINAL"          # 최종등록
    CANCEL_REQ     = "CANCEL_REQ"     # 등록포기 신청
    REFUNDED       = "REFUNDED"       # 환불 완료


class ScoreFormula(str, enum.Enum):
    STANDARD             = "standard"
    PHYSICAL_EDU         = "physical_edu"
    SPORTS_LEISURE       = "sports_leisure"
    SPORTS_REHAB         = "sports_rehab"
    SPORTS_REHAB_ATHLETE = "sports_rehab_athlete"
    SPORTS_GUIDANCE      = "sports_guidance"


class ViolencePolicy(str, enum.Enum):
    STANDARD = "standard"
    MEDICAL  = "medical"    # 의학과, 간호학과
    LIBERAL  = "liberal"    # 사범대학


# ─────────────────────────────────────────────
# 모집요강 (연도별 설정)
# ─────────────────────────────────────────────

class AdmissionPlan(Base):
    """모집요강 마스터"""
    __tablename__ = "admission_plans"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    school_code: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    year: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)   # 예: 2026학년도 수시
    plan_type: Mapped[str] = mapped_column(String(20), default="수시")  # 수시 | 정시
    is_published: Mapped[bool] = mapped_column(Boolean, default=False)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), onupdate=func.now())
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    jeonhyung_types: Mapped[list["JeonhyungType"]] = relationship(back_populates="plan")
    recruitment_units: Mapped[list["RecruitmentUnit"]] = relationship(back_populates="plan")


class JeonhyungType(Base):
    """전형 유형 (학생부교과 일반전형 등)"""
    __tablename__ = "jeonhyung_types"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    plan_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("admission_plans.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[str] = mapped_column(String(50))     # 학생부교과 | 학생부종합 | 실기/실적
    target: Mapped[str] = mapped_column(String(20))       # 정원내 | 정원외
    total_score: Mapped[int] = mapped_column(Integer, default=1000)
    has_attendance: Mapped[bool] = mapped_column(Boolean, default=False)
    suneung_active: Mapped[bool] = mapped_column(Boolean, default=False)
    suneung_rule: Mapped[str | None] = mapped_column(String(300))
    elements: Mapped[dict] = mapped_column(JSON, default=list)
    # 예: [{"name": "교과", "ratio": 100, "score": 1000}]
    tiebreak_rules: Mapped[dict] = mapped_column(JSON, default=list)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), onupdate=func.now())

    plan: Mapped["AdmissionPlan"] = relationship(back_populates="jeonhyung_types")


class RecruitmentUnit(Base):
    """모집단위 (학과별 모집인원 및 전형 설정)"""
    __tablename__ = "recruitment_units"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    plan_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("admission_plans.id", ondelete="CASCADE"))
    college: Mapped[str] = mapped_column(String(100))
    department: Mapped[str] = mapped_column(String(200), nullable=False)
    quota_inner: Mapped[int] = mapped_column(SmallInteger, default=0)
    quota_outer: Mapped[int] = mapped_column(SmallInteger, default=0)
    score_formula: Mapped[ScoreFormula] = mapped_column(
        Enum(ScoreFormula), default=ScoreFormula.STANDARD
    )
    suneung_apply: Mapped[bool] = mapped_column(Boolean, default=False)
    suneung_rule: Mapped[str | None] = mapped_column(String(200))
    violence_policy: Mapped[ViolencePolicy] = mapped_column(
        Enum(ViolencePolicy), default=ViolencePolicy.STANDARD
    )
    extra_config: Mapped[dict | None] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), onupdate=func.now())

    plan: Mapped["AdmissionPlan"] = relationship(back_populates="recruitment_units")
    applicants: Mapped[list["Applicant"]] = relationship(back_populates="unit")


# ─────────────────────────────────────────────
# 수험생
# ─────────────────────────────────────────────

class Applicant(Base):
    """수험생 원서 데이터"""
    __tablename__ = "applicants"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    school_code: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    plan_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("admission_plans.id"))
    unit_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey("recruitment_units.id"))
    jeonhyung_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey("jeonhyung_types.id"))

    exam_no: Mapped[str] = mapped_column(String(30), nullable=False, index=True)  # 수험번호
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    name_enc: Mapped[str | None] = mapped_column(Text)           # 암호화된 성명
    birth_date_enc: Mapped[str | None] = mapped_column(Text)     # 암호화된 생년월일
    contact_enc: Mapped[str | None] = mapped_column(Text)        # 암호화된 연락처

    absence_days: Mapped[int] = mapped_column(SmallInteger, default=0)
    violence_code: Mapped[int] = mapped_column(SmallInteger, default=0)
    apply_status: Mapped[ApplyStatus] = mapped_column(
        Enum(ApplyStatus), default=ApplyStatus.SUBMITTED
    )
    source_type: Mapped[str] = mapped_column(String(20), default="EXCEL")  # EXCEL | API | MANUAL

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), onupdate=func.now())
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    # 관계
    unit: Mapped["RecruitmentUnit | None"] = relationship(back_populates="applicants")
    subject_grades: Mapped[list["SubjectGrade"]] = relationship(
        back_populates="applicant", cascade="all, delete-orphan"
    )
    scoring_result: Mapped["ScoringResult | None"] = relationship(
        back_populates="applicant", uselist=False
    )
    registration: Mapped["Registration | None"] = relationship(
        back_populates="applicant", uselist=False
    )


class SubjectGrade(Base):
    """과목 성적"""
    __tablename__ = "subject_grades"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    applicant_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("applicants.id", ondelete="CASCADE"), index=True
    )
    subject_area: Mapped[str] = mapped_column(String(20))   # 국어 | 수학 | 영어 | 사회 | 과학
    subject_name: Mapped[str] = mapped_column(String(100))
    grade: Mapped[int] = mapped_column(SmallInteger)         # 1~9
    credit_unit: Mapped[int] = mapped_column(SmallInteger)
    subject_type: Mapped[str] = mapped_column(String(20), default="일반")  # 일반 | 진로선택
    school_year: Mapped[int | None] = mapped_column(SmallInteger)    # 1, 2, 3
    semester: Mapped[int | None] = mapped_column(SmallInteger)       # 1, 2
    achievement: Mapped[str | None] = mapped_column(String(1))       # A, B, C (진로선택)
    is_selected: Mapped[bool] = mapped_column(Boolean, default=False) # 12과목 선택 여부

    applicant: Mapped["Applicant"] = relationship(back_populates="subject_grades")


# ─────────────────────────────────────────────
# 사정 결과
# ─────────────────────────────────────────────

class ScoringSession(Base):
    """사정 실행 세션 (사정 1회 = 1 세션)"""
    __tablename__ = "scoring_sessions"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    plan_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("admission_plans.id"))
    school_code: Mapped[str] = mapped_column(String(20))
    triggered_by: Mapped[int | None] = mapped_column(BigInteger, ForeignKey("users.id"))
    total_count: Mapped[int] = mapped_column(Integer, default=0)
    processed_count: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(String(20), default="RUNNING")  # RUNNING | DONE | FAILED
    error_message: Mapped[str | None] = mapped_column(Text)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    results: Mapped[list["ScoringResult"]] = relationship(back_populates="session")


class ScoringResult(Base):
    """사정 결과 (학생 1명 = 1 레코드)"""
    __tablename__ = "scoring_results"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    applicant_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("applicants.id"), unique=True
    )
    session_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey("scoring_sessions.id"))

    avg_grade: Mapped[float | None] = mapped_column(Numeric(5, 3))
    subject_score: Mapped[float | None] = mapped_column(Numeric(8, 2))
    attendance_score: Mapped[float | None] = mapped_column(Numeric(6, 2))
    violence_penalty: Mapped[float] = mapped_column(Numeric(6, 2), default=0)
    total_score: Mapped[float | None] = mapped_column(Numeric(8, 2))
    max_score: Mapped[float | None] = mapped_column(Numeric(8, 2))

    is_excluded: Mapped[bool] = mapped_column(Boolean, default=False)
    exclusion_reason: Mapped[str | None] = mapped_column(String(200))

    dept_rank: Mapped[int | None] = mapped_column(Integer)
    reserve_no: Mapped[int | None] = mapped_column(Integer)
    pass_status: Mapped[PassStatus | None] = mapped_column(Enum(PassStatus))

    calculated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    applicant: Mapped["Applicant"] = relationship(back_populates="scoring_result")
    session: Mapped["ScoringSession | None"] = relationship(back_populates="results")


# ─────────────────────────────────────────────
# 등록/환불
# ─────────────────────────────────────────────

class Registration(Base):
    """등록 및 환불 관리"""
    __tablename__ = "registrations"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    applicant_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("applicants.id"), unique=True
    )
    reg_status: Mapped[RegistrationStatus] = mapped_column(
        Enum(RegistrationStatus), default=RegistrationStatus.NOT_REGISTERED
    )

    doc_registered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    fee_paid_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    fee_amount: Mapped[int | None] = mapped_column(Integer)

    refund_requested_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    refund_reason: Mapped[str | None] = mapped_column(String(500))
    refund_amount: Mapped[int | None] = mapped_column(Integer)
    refund_account_enc: Mapped[str | None] = mapped_column(Text)  # 암호화된 환불 계좌

    student_id: Mapped[str | None] = mapped_column(String(20))    # 학번
    notes: Mapped[str | None] = mapped_column(Text)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), onupdate=func.now())

    applicant: Mapped["Applicant"] = relationship(back_populates="registration")
