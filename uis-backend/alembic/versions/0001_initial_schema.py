"""초기 스키마 생성

Revision ID: 0001
Revises: 
Create Date: 2026-03-18
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── users
    op.create_table(
        "users",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("school_code", sa.String(20), nullable=False),
        sa.Column("username", sa.String(100), nullable=False),
        sa.Column("email", sa.String(200), nullable=False),
        sa.Column("hashed_password", sa.String(255), nullable=False),
        sa.Column("full_name", sa.String(100), nullable=False),
        sa.Column("role", sa.String(30), nullable=False, server_default="STAFF"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column("is_verified", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("password_changed_at", sa.DateTime(timezone=True)),
        sa.Column("failed_login_count", sa.SmallInteger(), server_default="0"),
        sa.Column("locked_until", sa.DateTime(timezone=True)),
        sa.Column("last_login_at", sa.DateTime(timezone=True)),
        sa.Column("last_login_ip", sa.String(45)),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True)),
        sa.Column("deleted_at", sa.DateTime(timezone=True)),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("username"),
        sa.UniqueConstraint("email"),
    )
    op.create_index("ix_users_school_code", "users", ["school_code"])

    # ── audit_logs
    op.create_table(
        "audit_logs",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("user_id", sa.BigInteger(), sa.ForeignKey("users.id", ondelete="SET NULL")),
        sa.Column("school_code", sa.String(20), nullable=False),
        sa.Column("action", sa.String(50), nullable=False),
        sa.Column("resource", sa.String(100), nullable=False),
        sa.Column("resource_id", sa.String(100)),
        sa.Column("detail", sa.Text()),
        sa.Column("ip_address", sa.String(45)),
        sa.Column("user_agent", sa.String(500)),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_audit_logs_school_code", "audit_logs", ["school_code"])
    op.create_index("ix_audit_logs_created_at", "audit_logs", ["created_at"])

    # ── admission_plans
    op.create_table(
        "admission_plans",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("school_code", sa.String(20), nullable=False),
        sa.Column("year", sa.SmallInteger(), nullable=False),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("plan_type", sa.String(20), server_default="수시"),
        sa.Column("is_published", sa.Boolean(), server_default="false"),
        sa.Column("published_at", sa.DateTime(timezone=True)),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True)),
        sa.Column("deleted_at", sa.DateTime(timezone=True)),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_admission_plans_school_code", "admission_plans", ["school_code"])

    # ── jeonhyung_types
    op.create_table(
        "jeonhyung_types",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("plan_id", sa.BigInteger(), sa.ForeignKey("admission_plans.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("category", sa.String(50)),
        sa.Column("target", sa.String(20)),
        sa.Column("total_score", sa.Integer(), server_default="1000"),
        sa.Column("has_attendance", sa.Boolean(), server_default="false"),
        sa.Column("suneung_active", sa.Boolean(), server_default="false"),
        sa.Column("suneung_rule", sa.String(300)),
        sa.Column("elements", sa.JSON(), server_default="[]"),
        sa.Column("tiebreak_rules", sa.JSON(), server_default="[]"),
        sa.Column("is_active", sa.Boolean(), server_default="true"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True)),
        sa.PrimaryKeyConstraint("id"),
    )

    # ── recruitment_units
    op.create_table(
        "recruitment_units",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("plan_id", sa.BigInteger(), sa.ForeignKey("admission_plans.id", ondelete="CASCADE"), nullable=False),
        sa.Column("college", sa.String(100)),
        sa.Column("department", sa.String(200), nullable=False),
        sa.Column("quota_inner", sa.SmallInteger(), server_default="0"),
        sa.Column("quota_outer", sa.SmallInteger(), server_default="0"),
        sa.Column("score_formula", sa.String(30), server_default="standard"),
        sa.Column("suneung_apply", sa.Boolean(), server_default="false"),
        sa.Column("suneung_rule", sa.String(200)),
        sa.Column("violence_policy", sa.String(20), server_default="standard"),
        sa.Column("extra_config", sa.JSON()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True)),
        sa.PrimaryKeyConstraint("id"),
    )

    # ── applicants
    op.create_table(
        "applicants",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("school_code", sa.String(20), nullable=False),
        sa.Column("plan_id", sa.BigInteger(), sa.ForeignKey("admission_plans.id")),
        sa.Column("unit_id", sa.BigInteger(), sa.ForeignKey("recruitment_units.id")),
        sa.Column("jeonhyung_id", sa.BigInteger(), sa.ForeignKey("jeonhyung_types.id")),
        sa.Column("exam_no", sa.String(30), nullable=False),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("name_enc", sa.Text()),
        sa.Column("birth_date_enc", sa.Text()),
        sa.Column("contact_enc", sa.Text()),
        sa.Column("absence_days", sa.SmallInteger(), server_default="0"),
        sa.Column("violence_code", sa.SmallInteger(), server_default="0"),
        sa.Column("apply_status", sa.String(20), server_default="SUBMITTED"),
        sa.Column("source_type", sa.String(20), server_default="EXCEL"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True)),
        sa.Column("deleted_at", sa.DateTime(timezone=True)),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_applicants_school_code", "applicants", ["school_code"])
    op.create_index("ix_applicants_exam_no", "applicants", ["exam_no"])

    # ── subject_grades
    op.create_table(
        "subject_grades",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("applicant_id", sa.BigInteger(), sa.ForeignKey("applicants.id", ondelete="CASCADE"), nullable=False),
        sa.Column("subject_area", sa.String(20)),
        sa.Column("subject_name", sa.String(100)),
        sa.Column("grade", sa.SmallInteger()),
        sa.Column("credit_unit", sa.SmallInteger()),
        sa.Column("subject_type", sa.String(20), server_default="일반"),
        sa.Column("school_year", sa.SmallInteger()),
        sa.Column("semester", sa.SmallInteger()),
        sa.Column("achievement", sa.String(1)),
        sa.Column("is_selected", sa.Boolean(), server_default="false"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_subject_grades_applicant_id", "subject_grades", ["applicant_id"])

    # ── scoring_sessions
    op.create_table(
        "scoring_sessions",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("plan_id", sa.BigInteger(), sa.ForeignKey("admission_plans.id")),
        sa.Column("school_code", sa.String(20)),
        sa.Column("triggered_by", sa.BigInteger(), sa.ForeignKey("users.id")),
        sa.Column("total_count", sa.Integer(), server_default="0"),
        sa.Column("processed_count", sa.Integer(), server_default="0"),
        sa.Column("status", sa.String(20), server_default="RUNNING"),
        sa.Column("error_message", sa.Text()),
        sa.Column("started_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("finished_at", sa.DateTime(timezone=True)),
        sa.PrimaryKeyConstraint("id"),
    )

    # ── scoring_results
    op.create_table(
        "scoring_results",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("applicant_id", sa.BigInteger(), sa.ForeignKey("applicants.id"), unique=True),
        sa.Column("session_id", sa.BigInteger(), sa.ForeignKey("scoring_sessions.id")),
        sa.Column("avg_grade", sa.Numeric(5, 3)),
        sa.Column("subject_score", sa.Numeric(8, 2)),
        sa.Column("attendance_score", sa.Numeric(6, 2)),
        sa.Column("violence_penalty", sa.Numeric(6, 2), server_default="0"),
        sa.Column("total_score", sa.Numeric(8, 2)),
        sa.Column("max_score", sa.Numeric(8, 2)),
        sa.Column("is_excluded", sa.Boolean(), server_default="false"),
        sa.Column("exclusion_reason", sa.String(200)),
        sa.Column("dept_rank", sa.Integer()),
        sa.Column("reserve_no", sa.Integer()),
        sa.Column("pass_status", sa.String(20)),
        sa.Column("calculated_at", sa.DateTime(timezone=True)),
        sa.Column("confirmed_at", sa.DateTime(timezone=True)),
        sa.PrimaryKeyConstraint("id"),
    )

    # ── registrations
    op.create_table(
        "registrations",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("applicant_id", sa.BigInteger(), sa.ForeignKey("applicants.id"), unique=True),
        sa.Column("reg_status", sa.String(30), server_default="NOT_REGISTERED"),
        sa.Column("doc_registered_at", sa.DateTime(timezone=True)),
        sa.Column("fee_paid_at", sa.DateTime(timezone=True)),
        sa.Column("fee_amount", sa.Integer()),
        sa.Column("refund_requested_at", sa.DateTime(timezone=True)),
        sa.Column("refund_reason", sa.String(500)),
        sa.Column("refund_amount", sa.Integer()),
        sa.Column("refund_account_enc", sa.Text()),
        sa.Column("student_id", sa.String(20)),
        sa.Column("notes", sa.Text()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True)),
        sa.PrimaryKeyConstraint("id"),
    )


def downgrade() -> None:
    op.drop_table("registrations")
    op.drop_table("scoring_results")
    op.drop_table("scoring_sessions")
    op.drop_table("subject_grades")
    op.drop_table("applicants")
    op.drop_table("recruitment_units")
    op.drop_table("jeonhyung_types")
    op.drop_table("admission_plans")
    op.drop_table("audit_logs")
    op.drop_table("users")
