"""
app/core/security.py
────────────────────
JWT 토큰 생성/검증, 비밀번호 해싱, 개인정보 암호화
"""
import base64
import hashlib
import hmac
import os
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from jose import JWTError, jwt
from passlib.context import CryptContext

from app.core.config import settings

# ── 비밀번호 해싱 (bcrypt)
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


# ─────────────────────────────────────────────
# 비밀번호 관련
# ─────────────────────────────────────────────

def hash_password(password: str) -> str:
    """비밀번호를 bcrypt로 해싱"""
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    """비밀번호 검증"""
    return pwd_context.verify(plain, hashed)


# ─────────────────────────────────────────────
# JWT 토큰
# ─────────────────────────────────────────────

def create_access_token(
    subject: str | Any,
    expires_delta: Optional[timedelta] = None,
    extra_claims: dict = None,
) -> str:
    """액세스 토큰 생성"""
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    payload = {
        "sub": str(subject),
        "exp": expire,
        "iat": datetime.now(timezone.utc),
        "type": "access",
    }
    if extra_claims:
        payload.update(extra_claims)
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_refresh_token(subject: str | Any) -> str:
    """리프레시 토큰 생성"""
    expire = datetime.now(timezone.utc) + timedelta(
        days=settings.REFRESH_TOKEN_EXPIRE_DAYS
    )
    payload = {
        "sub": str(subject),
        "exp": expire,
        "iat": datetime.now(timezone.utc),
        "type": "refresh",
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_token(token: str) -> dict:
    """토큰 디코딩 및 검증. 실패 시 JWTError 발생"""
    return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])


def verify_token_type(payload: dict, expected_type: str) -> bool:
    return payload.get("type") == expected_type


# ─────────────────────────────────────────────
# 개인정보 암호화 (AES-256-GCM 대신 간단한 Fernet 방식)
# 프로덕션에서는 AWS KMS 또는 HashiCorp Vault 권장
# ─────────────────────────────────────────────

def _get_fernet():
    """Fernet 암호화 키 생성 (cryptography 패키지 사용)"""
    try:
        from cryptography.fernet import Fernet
        # 설정 키를 Fernet 호환 32바이트로 변환
        key_bytes = settings.ENCRYPTION_KEY.encode()[:32].ljust(32, b"0")
        b64_key = base64.urlsafe_b64encode(key_bytes)
        return Fernet(b64_key)
    except ImportError:
        return None


def encrypt_pii(plaintext: str) -> str:
    """개인정보 필드 암호화 (주민번호, 연락처 등)"""
    if not plaintext:
        return ""
    fernet = _get_fernet()
    if fernet is None:
        # cryptography 미설치 시 base64로 폴백 (개발 환경용)
        return base64.b64encode(plaintext.encode()).decode()
    return fernet.encrypt(plaintext.encode()).decode()


def decrypt_pii(ciphertext: str) -> str:
    """개인정보 필드 복호화"""
    if not ciphertext:
        return ""
    fernet = _get_fernet()
    if fernet is None:
        return base64.b64decode(ciphertext.encode()).decode()
    return fernet.decrypt(ciphertext.encode()).decode()


def mask_name(name: str) -> str:
    """성명 마스킹: 홍길동 → 홍*동"""
    if not name or len(name) < 2:
        return name
    return name[0] + "*" * (len(name) - 2) + name[-1]


def mask_contact(contact: str) -> str:
    """연락처 마스킹: 010-1234-5678 → 010-****-5678"""
    if not contact:
        return contact
    parts = contact.split("-")
    if len(parts) == 3:
        return f"{parts[0]}-****-{parts[2]}"
    return contact[:3] + "****" + contact[-4:]


def mask_ssn(ssn: str) -> str:
    """주민번호 마스킹: 900101-1234567 → 900101-*******"""
    if not ssn or len(ssn) < 6:
        return ssn
    parts = ssn.split("-")
    if len(parts) == 2:
        return f"{parts[0]}-{'*' * len(parts[1])}"
    return ssn[:6] + "-" + "*" * 7
