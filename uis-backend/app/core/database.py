"""
app/core/database.py
────────────────────
비동기 PostgreSQL 연결 (SQLAlchemy 2.0 + asyncpg)
"""
from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy import event, text

from app.core.config import settings


# ── 비동기 엔진 생성
engine = create_async_engine(
    settings.DATABASE_URL,
    pool_size=settings.DB_POOL_SIZE,
    max_overflow=settings.DB_MAX_OVERFLOW,
    pool_pre_ping=True,          # 연결 유효성 자동 확인
    pool_recycle=3600,           # 1시간마다 연결 갱신
    echo=settings.DEBUG,         # 개발 시 SQL 로그 출력
)

# ── 세션 팩토리
AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)


# ── Base 모델 클래스
class Base(DeclarativeBase):
    pass


# ── DB 세션 의존성 주입 (FastAPI Depends)
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


# ── 헬스체크용 연결 테스트
async def check_db_connection() -> bool:
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
        return True
    except Exception:
        return False
