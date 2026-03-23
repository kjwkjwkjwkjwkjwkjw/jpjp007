#!/bin/bash
# UIS 입학관리시스템 초기 설정 스크립트

set -e

echo "🚀 UIS 입학관리시스템 초기 설정"
echo "================================="

# .env 파일 생성
if [ ! -f .env ]; then
    echo "📝 .env 파일 생성 중..."
    cp .env.example .env
    # SECRET_KEY 자동 생성
    SECRET_KEY=$(python3 -c "import secrets; print(secrets.token_hex(32))")
    sed -i "s/your-secret-key-here/$SECRET_KEY/" .env
    echo "   ✅ .env 파일 생성 완료 (SECRET_KEY 자동 생성됨)"
else
    echo "   ℹ️  .env 파일이 이미 존재합니다"
fi

# Docker 빌드 & 시작
echo "🐳 Docker Compose 빌드 중..."
docker-compose build

echo "🐳 서비스 시작 중..."
docker-compose up -d postgres redis

echo "⏳ PostgreSQL 준비 대기 중..."
sleep 5

echo "📊 DB 마이그레이션 실행..."
docker-compose run --rm api alembic upgrade head

echo "🔑 초기 관리자 계정 생성..."
docker-compose run --rm api python3 scripts/create_admin.py

echo "🐳 전체 서비스 시작..."
docker-compose up -d

echo ""
echo "✅ 설정 완료!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  프론트엔드: http://localhost:3000"
echo "  API Docs:   http://localhost:8000/docs"
echo "  초기 계정:  admin@{학교코드} / admin1234!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
