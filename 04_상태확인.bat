@echo off
title UIS - Status Check

echo.
echo ================================
echo   UIS - Container Status
echo ================================
echo.

cd /d "%~dp0uis-backend"

echo [Containers]
docker-compose ps

echo.
echo [Recent Logs - last 50 lines]
docker-compose logs --tail=50

echo.
pause
