"""
app/api/v1/auth.py
──────────────────
인증 API 라우터
POST /api/v1/auth/login
POST /api/v1/auth/refresh
POST /api/v1/auth/logout
GET  /api/v1/auth/me
POST /api/v1/auth/change-password
"""
from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import CurrentUser, log_audit, get_current_user
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
    verify_token_type,
)
from app.core.config import settings
from app.models.user import User
from app.schemas.auth import (
    ChangePasswordRequest,
    LoginRequest,
    RefreshRequest,
    TokenResponse,
    UserResponse,
)

router = APIRouter(prefix="/auth", tags=["인증"])

# 로그인 실패 허용 횟수
MAX_FAILED_ATTEMPTS = 5
LOCKOUT_MINUTES = 15


# ─────────────────────────────────────────────
# POST /auth/login
# ─────────────────────────────────────────────

@router.post("/login", response_model=TokenResponse, summary="로그인")
async def login(
    body: LoginRequest,
    request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """
    JWT 액세스 토큰 + 리프레시 토큰 발급.
    - 5회 연속 실패 시 15분 계정 잠금
    - 로그인 이력 감사 로그 자동 기록
    """
    # 사용자 조회 (학교코드 + 사용자명)
    result = await db.execute(
        select(User).where(
            User.username == body.username,
            User.school_code == body.school_code,
            User.deleted_at.is_(None),
        )
    )
    user: User | None = result.scalar_one_or_none()

    # 계정 없음 → 타이밍 공격 방지를 위해 동일한 지연
    if user is None:
        verify_password("dummy", "$2b$12$dummy.hash.to.prevent.timing.attack")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="사용자명 또는 비밀번호가 올바르지 않습니다",
        )

    # 계정 잠금 확인
    if user.is_locked:
        remaining = int((user.locked_until - datetime.now(timezone.utc)).total_seconds() / 60)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"계정이 잠겼습니다. 약 {remaining}분 후 다시 시도하세요.",
        )

    # 비밀번호 검증
    if not verify_password(body.password, user.hashed_password):
        # 실패 횟수 증가
        new_count = (user.failed_login_count or 0) + 1
        lock_until = None
        if new_count >= MAX_FAILED_ATTEMPTS:
            lock_until = datetime.now(timezone.utc) + timedelta(minutes=LOCKOUT_MINUTES)

        await db.execute(
            update(User)
            .where(User.id == user.id)
            .values(failed_login_count=new_count, locked_until=lock_until)
        )
        await db.commit()

        msg = f"비밀번호가 올바르지 않습니다. ({new_count}/{MAX_FAILED_ATTEMPTS}회 실패)"
        if lock_until:
            msg = f"비밀번호 {MAX_FAILED_ATTEMPTS}회 오류로 계정이 {LOCKOUT_MINUTES}분 잠겼습니다."
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=msg)

    # 비활성 계정
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="비활성화된 계정입니다. 관리자에게 문의하세요.",
        )

    # ── 로그인 성공 처리
    ip = None
    forwarded = request.headers.get("X-Forwarded-For")
    ip = forwarded.split(",")[0].strip() if forwarded else (
        request.client.host if request.client else None
    )

    await db.execute(
        update(User)
        .where(User.id == user.id)
        .values(
            failed_login_count=0,
            locked_until=None,
            last_login_at=datetime.now(timezone.utc),
            last_login_ip=ip,
        )
    )

    # 감사 로그
    await log_audit(db, user, "LOGIN", "auth", detail="로그인 성공", request=request)
    await db.commit()

    # 토큰 생성 (역할 정보 포함)
    access_token = create_access_token(
        subject=user.id,
        extra_claims={
            "role": user.role.value,
            "school_code": user.school_code,
            "username": user.username,
        },
    )
    refresh_token = create_refresh_token(subject=user.id)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=UserResponse.model_validate(user),
    )


# ─────────────────────────────────────────────
# POST /auth/refresh
# ─────────────────────────────────────────────

@router.post("/refresh", response_model=TokenResponse, summary="토큰 갱신")
async def refresh_token(
    body: RefreshRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """리프레시 토큰으로 새 액세스 토큰 발급"""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="리프레시 토큰이 유효하지 않습니다",
    )
    try:
        from jose import JWTError
        payload = decode_token(body.refresh_token)
        if not verify_token_type(payload, "refresh"):
            raise credentials_exception
        user_id = int(payload["sub"])
    except Exception:
        raise credentials_exception

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user or not user.is_active or user.is_deleted:
        raise credentials_exception

    access_token = create_access_token(
        subject=user.id,
        extra_claims={
            "role": user.role.value,
            "school_code": user.school_code,
            "username": user.username,
        },
    )
    new_refresh = create_refresh_token(subject=user.id)

    return TokenResponse(
        access_token=access_token,
        refresh_token=new_refresh,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=UserResponse.model_validate(user),
    )


# ─────────────────────────────────────────────
# POST /auth/logout
# ─────────────────────────────────────────────

@router.post("/logout", summary="로그아웃")
async def logout(
    current_user: CurrentUser,
    request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """로그아웃 (감사 로그 기록, 실제 토큰 블랙리스트는 Redis 사용 권장)"""
    await log_audit(db, current_user, "LOGOUT", "auth", request=request)
    # TODO: Redis에 토큰 블랙리스트 추가
    return {"success": True, "message": "로그아웃 되었습니다"}


# ─────────────────────────────────────────────
# GET /auth/me
# ─────────────────────────────────────────────

@router.get("/me", response_model=UserResponse, summary="내 정보 조회")
async def get_me(current_user: CurrentUser):
    """현재 로그인한 사용자 정보 반환"""
    return UserResponse.model_validate(current_user)


# ─────────────────────────────────────────────
# POST /auth/change-password
# ─────────────────────────────────────────────

@router.post("/change-password", summary="비밀번호 변경")
async def change_password(
    body: ChangePasswordRequest,
    current_user: CurrentUser,
    request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """비밀번호 변경 (현재 비밀번호 확인 필요)"""
    if not verify_password(body.current_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="현재 비밀번호가 올바르지 않습니다",
        )

    await db.execute(
        update(User)
        .where(User.id == current_user.id)
        .values(
            hashed_password=hash_password(body.new_password),
            password_changed_at=datetime.now(timezone.utc),
        )
    )
    await log_audit(db, current_user, "CHANGE_PASSWORD", "auth", request=request)

    return {"success": True, "message": "비밀번호가 변경되었습니다"}


# ─────────────────────────────────────────────
# 사용자 관리 엔드포인트 (ADMIN 전용)
# ─────────────────────────────────────────────

from pydantic import BaseModel as _BaseModel
from sqlalchemy import select as _select

class UserCreateReq(_BaseModel):
    username: str
    name: str
    password: str
    role: str = "STAFF"
    is_active: bool = True

class UserUpdateReq(_BaseModel):
    name: str | None = None
    role: str | None = None
    is_active: bool | None = None
    password: str | None = None


@router.get("/users", summary="사용자 목록 조회 (관리자)")
async def list_users(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.core.deps import require_roles, get_current_user
    require_roles(current_user, ["ADMIN", "SUPER_ADMIN"])
    result = await db.execute(
        _select(User)
        .where(User.school_code == current_user.school_code, User.is_deleted == False)
        .order_by(User.created_at.desc())
    )
    users = result.scalars().all()
    return [
        {
            "id": u.id, "username": u.username, "name": u.name,
            "role": u.role.value if hasattr(u.role, "value") else u.role,
            "is_active": u.is_active, "is_locked": u.is_locked,
            "created_at": u.created_at.isoformat() if u.created_at else None,
        }
        for u in users
    ]


@router.post("/users", status_code=201, summary="사용자 생성 (관리자)")
async def create_user(
    body: UserCreateReq,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.core.deps import require_roles
    from app.models.user import UserRole
    require_roles(current_user, ["ADMIN", "SUPER_ADMIN"])

    exists = await db.execute(
        _select(User).where(User.username == body.username, User.school_code == current_user.school_code)
    )
    if exists.scalar_one_or_none():
        raise HTTPException(409, "이미 존재하는 아이디입니다")

    try:
        role_enum = UserRole(body.role.upper())
    except ValueError:
        role_enum = UserRole.STAFF

    user = User(
        school_code=current_user.school_code,
        username=body.username,
        name=body.name,
        hashed_password=hash_password(body.password),
        role=role_enum,
        is_active=body.is_active,
    )
    db.add(user)
    await db.flush()
    return {"id": user.id, "username": user.username, "name": user.name}


@router.put("/users/{user_id}", summary="사용자 수정 (관리자)")
async def update_user(
    user_id: int,
    body: UserUpdateReq,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.core.deps import require_roles
    from app.models.user import UserRole
    require_roles(current_user, ["ADMIN", "SUPER_ADMIN"])

    result = await db.execute(
        _select(User).where(User.id == user_id, User.school_code == current_user.school_code)
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(404, "사용자를 찾을 수 없습니다")

    if body.name:       user.name = body.name
    if body.role:
        try: user.role = UserRole(body.role.upper())
        except: pass
    if body.is_active is not None: user.is_active = body.is_active
    if body.password:   user.hashed_password = hash_password(body.password)
    if body.is_active:  user.is_locked = False  # 활성화 시 잠금 해제

    return {"success": True}


@router.delete("/users/{user_id}", status_code=204, summary="사용자 삭제 (관리자)")
async def delete_user(
    user_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.core.deps import require_roles
    require_roles(current_user, ["SUPER_ADMIN"])

    result = await db.execute(
        _select(User).where(User.id == user_id, User.school_code == current_user.school_code)
    )
    user = result.scalar_one_or_none()
    if not user: raise HTTPException(404)
    if user.id == current_user.id: raise HTTPException(400, "자기 자신은 삭제할 수 없습니다")
    user.is_deleted = True
