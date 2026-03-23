@echo off
title UIS - First Install

echo.
echo ================================================
echo   UIS Admission System - First Install (1 time)
echo ================================================
echo.

docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker Desktop is not installed.
    echo.
    echo Please install Docker Desktop from:
    echo   https://www.docker.com/products/docker-desktop
    echo.
    echo After install, run Docker Desktop and wait for
    echo the tray icon to turn green, then run this again.
    echo.
    pause
    exit /b 1
)

docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker Desktop is not running.
    echo Please start Docker Desktop and wait until ready.
    echo.
    pause
    exit /b 1
)

echo [OK] Docker is running.
echo.

cd /d "%~dp0uis-backend"
if %errorlevel% neq 0 (
    echo [ERROR] Cannot find uis-backend folder.
    pause
    exit /b 1
)

echo [1/3] Building Docker images and starting containers...
echo       (First run takes 5-10 minutes)
echo.
docker-compose up -d --build
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Failed to start containers.
    echo Check the error message above.
    pause
    exit /b 1
)

echo.
echo [2/3] Waiting for DB to be ready... (15 sec)
timeout /t 15 /nobreak >nul

echo.
echo [3/3] Creating admin account...
docker-compose exec -T api python3 scripts/create_admin.py

echo.
echo ================================================
echo   Install Complete!
echo ------------------------------------------------
echo   API Server : http://localhost:8000
echo   API Docs   : http://localhost:8000/docs
echo ------------------------------------------------
echo   Login: admin / admin1234!
echo ================================================
echo.
echo Next time, use [01_start.bat] to start the server.
echo.
pause
