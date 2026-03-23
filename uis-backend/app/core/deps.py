"""
app/core/deps.py
────────────────
FastAPI 의존성 주입 (인증, DB 세션, 권한 확인)
"""
from datetime import datetime, timezone
from typing import Annotated

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import decode_token, verify_token_type
from app.models.user import AuditLog, User, UserRole

# ── HTTP Bearer 토큰 추출기
bearer_scheme = HTTPBearer(auto_error=False)


# ─────────────────────────────────────────────
# 현재 사용자 조회
# ─────────────────────────────────────────────

async def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> User:
    """JWT 토큰으로 현재 사용자 조회"""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="인증 정보가 유효하지 않습니다",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if not credentials:
        raise credentials_exception

    try:
        payload = decode_token(credentials.credentials)
        if not verify_token_type(payload, "access"):
            raise credentials_exception
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    result = await db.execute(select(User).where(User.id == int(user_id)))
    user = result.scalar_one_or_none()

    if user is None or user.is_deleted:
        raise credentials_exception
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="비활성화된 계정입니다. 관리자에게 문의하세요.",
        )
    if user.is_locked:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"계정이 잠겼습니다. {user.locked_until.strftime('%H:%M')} 이후 재시도하세요.",
        )
    return user


# ─────────────────────────────────────────────
# 역할 기반 권한 체크 (RBAC)
# ─────────────────────────────────────────────

def require_role(*roles: UserRole):
    """특정 역할 이상 권한 요구"""
    async def checker(
        current_user: Annotated[User, Depends(get_current_user)]
    ) -> User:
        if current_user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"이 작업은 {', '.join(r.value for r in roles)} 권한이 필요합니다.",
            )
        return current_user
    return checker


# 편의 의존성
CurrentUser = Annotated[User, Depends(get_current_user)]
AdminUser   = Annotated[User, Depends(require_role(UserRole.SUPER_ADMIN, UserRole.SCHOOL_ADMIN))]
StaffUser   = Annotated[User, Depends(require_role(
    UserRole.SUPER_ADMIN, UserRole.SCHOOL_ADMIN, UserRole.STAFF
))]


# ─────────────────────────────────────────────
# 감사 로그 기록
# ─────────────────────────────────────────────

async def log_audit(
    db: AsyncSession,
    user: User,
    action: str,
    resource: str,
    resource_id: str | None = None,
    detail: str | None = None,
    request: Request | None = None,
):
    """감사 로그 기록 (개인정보보호법 준수)"""
    ip = None
    ua = None
    if request:
        # 프록시 뒤 실제 IP 추출
        forwarded = request.headers.get("X-Forwarded-For")
        ip = forwarded.split(",")[0].strip() if forwarded else request.client.host
        ua = request.headers.get("User-Agent", "")[:500]

    log = AuditLog(
        user_id=user.id,
        school_code=user.school_code,
        action=action,
        resource=resource,
        resource_id=str(resource_id) if resource_id else None,
        detail=detail,
        ip_address=ip,
        user_agent=ua,
    )
    db.add(log)
    # commit은 요청 종료 시 get_db()에서 자동 처리


def require_roles(user: User, roles: list[str]):
    """역할 목록 기반 권한 체크 (list 버전)"""
    if user.role.value not in roles and "SUPER_ADMIN" not in roles:
        if user.role != UserRole.SUPER_ADMIN:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"이 작업은 {roles} 권한이 필요합니다.",
            )
