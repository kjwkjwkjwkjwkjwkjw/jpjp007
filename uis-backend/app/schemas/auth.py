"""
app/schemas/auth.py
────────────────────
인증 관련 Pydantic 스키마 (요청/응답 직렬화)
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field, field_validator
import re


# ─────────────────────────────────────────────
# 공통 응답 래퍼
# ─────────────────────────────────────────────

class APIResponse(BaseModel):
    success: bool = True
    message: str = ""
    data: Optional[dict | list] = None


class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    size: int
    has_next: bool


# ─────────────────────────────────────────────
# 인증 스키마
# ─────────────────────────────────────────────

class LoginRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=100)
    password: str = Field(..., min_length=8)
    school_code: str = Field(..., min_length=2, max_length=20)

    model_config = {"json_schema_extra": {
        "example": {
            "username": "admin",
            "password": "SecurePass123!",
            "school_code": "CKU"
        }
    }}


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int           # 초 단위
    user: "UserResponse"


class RefreshRequest(BaseModel):
    refresh_token: str


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=8)
    confirm_password: str

    @field_validator("new_password")
    @classmethod
    def validate_password_strength(cls, v: str) -> str:
        if not re.search(r"[A-Z]", v):
            raise ValueError("대문자를 포함해야 합니다")
        if not re.search(r"[a-z]", v):
            raise ValueError("소문자를 포함해야 합니다")
        if not re.search(r"\d", v):
            raise ValueError("숫자를 포함해야 합니다")
        if not re.search(r"[!@#$%^&*]", v):
            raise ValueError("특수문자(!@#$%^&*)를 포함해야 합니다")
        return v

    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, v: str, info) -> str:
        if "new_password" in info.data and v != info.data["new_password"]:
            raise ValueError("비밀번호가 일치하지 않습니다")
        return v


# ─────────────────────────────────────────────
# 사용자 스키마
# ─────────────────────────────────────────────

class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=8)
    full_name: str = Field(..., min_length=2, max_length=100)
    role: str = "STAFF"
    school_code: str


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    full_name: str
    role: str
    school_code: str
    is_active: bool
    last_login_at: Optional[datetime] = None
    created_at: datetime

    model_config = {"from_attributes": True}
