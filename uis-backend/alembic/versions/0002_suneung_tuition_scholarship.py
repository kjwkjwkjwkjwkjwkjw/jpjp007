"""
alembic/versions/0002_suneung_tuition_scholarship.py
──────────────────────────────────────────────────────
수능 성적 / 등록금 / 장학금 / 가상계좌 / 업로드이력 테이블 추가
"""
from alembic import op
import sqlalchemy as sa

revision     = "0002"
down_revision = "0001"
branch_labels = None
depends_on    = None


def upgrade() -> None:

    # ── suneung_scores (수능 성적)
    op.create_table(
        "suneung_scores",
        sa.Column("id",            sa.BigInteger(), autoincrement=True, primary_key=True),
        sa.Column("exam_no",       sa.String(30),   nullable=False, index=True),
        sa.Column("plan_id",       sa.BigInteger(), sa.ForeignKey("admission_plans.id")),
        sa.Column("korean_std",    sa.SmallInteger()),
        sa.Column("korean_pct",    sa.SmallInteger()),
        sa.Column("korean_grade",  sa.SmallInteger()),
        sa.Column("korean_elec",   sa.String(20)),
        sa.Column("math_std",      sa.SmallInteger()),
        sa.Column("math_pct",      sa.SmallInteger()),
        sa.Column("math_grade",    sa.SmallInteger()),
        sa.Column("math_elec",     sa.String(20)),
        sa.Column("english_grade", sa.SmallInteger()),
        sa.Column("history_grade", sa.SmallInteger()),
        sa.Column("exp1_code",     sa.String(4)),
        sa.Column("exp1_std",      sa.SmallInteger()),
        sa.Column("exp1_pct",      sa.SmallInteger()),
        sa.Column("exp1_grade",    sa.SmallInteger()),
        sa.Column("exp2_code",     sa.String(4)),
        sa.Column("exp2_std",      sa.SmallInteger()),
        sa.Column("exp2_pct",      sa.SmallInteger()),
        sa.Column("exp2_grade",    sa.SmallInteger()),
        sa.Column("sec_code",      sa.String(4)),
        sa.Column("sec_pct",       sa.SmallInteger()),
        sa.Column("sec_grade",     sa.SmallInteger()),
        sa.Column("suneung_satisfied", sa.Boolean()),      # 수능최저 충족 여부
        sa.Column("created_at",    sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.UniqueConstraint("exam_no", "plan_id", name="uq_suneung_exam_plan"),
    )
    op.create_index("ix_suneung_plan", "suneung_scores", ["plan_id"])

    # ── tuition_settings (등록금 책정)
    op.create_table(
        "tuition_settings",
        sa.Column("id",            sa.BigInteger(), autoincrement=True, primary_key=True),
        sa.Column("school_code",   sa.String(20),  nullable=False, index=True),
        sa.Column("plan_id",       sa.BigInteger(), sa.ForeignKey("admission_plans.id")),
        sa.Column("unit_id",       sa.BigInteger(), sa.ForeignKey("recruitment_units.id"), nullable=True),
        sa.Column("grade",         sa.SmallInteger(), server_default="1"),
        sa.Column("admission_fee", sa.Integer(), server_default="500000"),
        sa.Column("tuition",       sa.Integer(), nullable=False),
        sa.Column("misc_fee",      sa.Integer(), server_default="0"),
        sa.Column("total_fee",     sa.Integer()),
        sa.Column("deposit",       sa.Integer(), server_default="200000"),
        sa.Column("active",        sa.String(1), server_default="Y"),
        sa.Column("created_at",    sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("updated_at",    sa.DateTime(timezone=True)),
    )

    # ── scholarship_types (장학금 종류)
    op.create_table(
        "scholarship_types",
        sa.Column("id",          sa.BigInteger(), autoincrement=True, primary_key=True),
        sa.Column("school_code", sa.String(20), nullable=False, index=True),
        sa.Column("category",    sa.String(20), nullable=False),  # 국가장학금|교내장학금|외부장학금|감면
        sa.Column("name",        sa.String(200), nullable=False),
        sa.Column("basis",       sa.String(300)),
        sa.Column("max_amount",  sa.Integer()),
        sa.Column("scope",       sa.String(100)),
        sa.Column("active",      sa.String(1), server_default="Y"),
        sa.Column("created_at",  sa.DateTime(timezone=True), server_default=sa.text("now()")),
    )

    # ── student_scholarships (학생별 장학금)
    op.create_table(
        "student_scholarships",
        sa.Column("id",                 sa.BigInteger(), autoincrement=True, primary_key=True),
        sa.Column("applicant_id",       sa.BigInteger(), sa.ForeignKey("applicants.id", ondelete="CASCADE"),
                  nullable=False, index=True),
        sa.Column("scholarship_type_id",sa.BigInteger(), sa.ForeignKey("scholarship_types.id"), nullable=True),
        sa.Column("category",           sa.String(20)),
        sa.Column("name",               sa.String(200)),
        sa.Column("amount",             sa.Integer(), nullable=False),
        sa.Column("source",             sa.String(20), server_default="MANUAL"),  # MANUAL|UPLOAD|API
        sa.Column("confirmed",          sa.Boolean(), server_default="false"),
        sa.Column("note",               sa.Text()),
        sa.Column("created_at",         sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("updated_at",         sa.DateTime(timezone=True)),
    )

    # ── virtual_accounts (가상계좌)
    op.create_table(
        "virtual_accounts",
        sa.Column("id",            sa.BigInteger(), autoincrement=True, primary_key=True),
        sa.Column("applicant_id",  sa.BigInteger(), sa.ForeignKey("applicants.id"), unique=True),
        sa.Column("bank_name",     sa.String(50)),
        sa.Column("account_no",    sa.String(50)),
        sa.Column("due_amount",    sa.Integer()),
        sa.Column("paid_amount",   sa.Integer(), server_default="0"),
        sa.Column("paid_at",       sa.DateTime(timezone=True)),
        sa.Column("pay_status",    sa.String(20), server_default="UNPAID"),  # UNPAID|PAID|PARTIAL
        sa.Column("issued_at",     sa.DateTime(timezone=True), server_default=sa.text("now()")),
    )

    # ── upload_logs (파일 업로드 이력 / 감사)
    op.create_table(
        "upload_logs",
        sa.Column("id",           sa.BigInteger(), autoincrement=True, primary_key=True),
        sa.Column("school_code",  sa.String(20),  nullable=False, index=True),
        sa.Column("upload_type",  sa.String(30),  nullable=False, index=True),
        # DB3|SUNEUNG|APPLICANT|SCHOLARSHIP|PAYMENT|TRANSFER
        sa.Column("filename",     sa.String(300)),
        sa.Column("plan_id",      sa.BigInteger(), sa.ForeignKey("admission_plans.id"), nullable=True),
        sa.Column("total_count",  sa.Integer()),
        sa.Column("ok_count",     sa.Integer()),
        sa.Column("error_count",  sa.Integer()),
        sa.Column("uploaded_by",  sa.BigInteger(), sa.ForeignKey("users.id")),
        sa.Column("uploaded_at",  sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("status",       sa.String(20), server_default="DONE"),
        sa.Column("error_detail", sa.Text()),
    )
    op.create_index("ix_upload_logs_plan_type", "upload_logs", ["plan_id", "upload_type"])

    # ── scoring_results 에 수능최저 컬럼 추가
    op.add_column("scoring_results",
        sa.Column("suneung_satisfied", sa.Boolean(), nullable=True)
    )

    # ── 성능 인덱스
    op.create_index(
        "ix_applicants_plan_active",
        "applicants",
        ["plan_id"],
        postgresql_where=sa.text("deleted_at IS NULL"),
    )
    op.create_index(
        "ix_subject_grades_applicant_type",
        "subject_grades",
        ["applicant_id", "subject_type"],
    )
    op.create_index(
        "ix_scoring_results_pass_status",
        "scoring_results",
        ["pass_status"],
    )


def downgrade() -> None:
    op.drop_index("ix_scoring_results_pass_status", "scoring_results")
    op.drop_index("ix_subject_grades_applicant_type", "subject_grades")
    op.drop_index("ix_applicants_plan_active", "applicants")
    op.drop_column("scoring_results", "suneung_satisfied")
    op.drop_index("ix_upload_logs_plan_type", "upload_logs")
    op.drop_table("upload_logs")
    op.drop_table("virtual_accounts")
    op.drop_table("student_scholarships")
    op.drop_table("scholarship_types")
    op.drop_table("tuition_settings")
    op.drop_index("ix_suneung_plan", "suneung_scores")
    op.drop_table("suneung_scores")
