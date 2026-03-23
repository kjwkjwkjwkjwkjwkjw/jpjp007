"""
app/core/config.py
─────────────────
환경변수 기반 설정 관리 (Pydantic Settings)
"""
from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ── 앱 기본
    APP_NAME: str = "UIS 대학입학 관리 시스템"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    ENVIRONMENT: str = "development"

    # ── 보안
    SECRET_KEY: str = "dev-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480    # 8시간
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    ENCRYPTION_KEY: str = "dev-enc-key-32-chars-padded!!!!"

    # ── DB
    DATABASE_URL: str = "postgresql+asyncpg://uis_user:uis_password@localhost:5432/uis_db"
    DB_POOL_SIZE: int = 10
    DB_MAX_OVERFLOW: int = 20

    # ── Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # ── 학교
    SCHOOL_CODE: str = "CKU"
    SCHOOL_NAME: str = "가톨릭관동대학교"
    ADMISSION_YEAR: int = 2026

    # ── Claude AI
    ANTHROPIC_API_KEY: str = ""

    # ── CORS
    ALLOWED_ORIGINS: str = "http://localhost:3000,http://localhost:5173"

    @property
    def allowed_origins_list(self) -> List[str]:
        return [o.strip() for o in self.ALLOWED_ORIGINS.split(",")]

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
