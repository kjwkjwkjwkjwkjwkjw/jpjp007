"""
초기 슈퍼관리자 계정 생성
사용: python3 scripts/create_admin.py
"""
import asyncio
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from app.core.database import AsyncSessionLocal
from app.core.security import hash_password
from app.models.user import User, UserRole
from sqlalchemy import select


async def create_admin():
    school_code = os.getenv("SCHOOL_CODE", "DEFAULT")
    username    = "admin"
    password    = "admin1234!"

    async with AsyncSessionLocal() as db:
        # 이미 존재하면 스킵
        exists = await db.execute(
            select(User).where(User.username == username, User.school_code == school_code)
        )
        if exists.scalar_one_or_none():
            print(f"ℹ️  admin@{school_code} 계정이 이미 존재합니다")
            return

        user = User(
            school_code     = school_code,
            username        = username,
            email           = f"admin@{school_code.lower()}.uis",
            full_name       = "슈퍼관리자",
            hashed_password = hash_password(password),
            role            = UserRole.SUPER_ADMIN,
            is_active       = True,
        )
        db.add(user)
        await db.commit()
        print(f"✅ 관리자 계정 생성 완료: {username}@{school_code} / {password}")
        print("   ⚠️  첫 로그인 후 반드시 비밀번호를 변경하세요!")


if __name__ == "__main__":
    asyncio.run(create_admin())
