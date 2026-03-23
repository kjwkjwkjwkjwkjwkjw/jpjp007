-- ─────────────────────────────────────────────
-- UIS DB 초기화 스크립트
-- Docker 최초 실행 시 자동 실행됨
-- ─────────────────────────────────────────────

-- 확장 기능
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 감사 로그 자동 파티셔닝 (선택적 - 대규모 운영 시)
-- CREATE TABLE audit_logs_2026 PARTITION OF audit_logs FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');

-- 기본 인덱스 최적화
-- (Alembic 마이그레이션 후 실행됨)

COMMENT ON DATABASE uis_db IS 'UIS 대학입학 관리 시스템 데이터베이스';
