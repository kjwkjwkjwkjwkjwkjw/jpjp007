@echo off
title UIS - Start Server

echo.
echo ================================
echo   UIS - Start Server
echo ================================
echo.

docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker Desktop is not running.
    pause
    exit /b 1
)

cd /d "%~dp0uis-backend"
docker-compose up -d

echo.
timeout /t 5 /nobreak >nul

echo.
echo ================================
echo   Server Started!
echo   API  : http://localhost:8000
echo   Docs : http://localhost:8000/docs
echo ================================
echo.
pause
