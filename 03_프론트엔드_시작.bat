@echo off
title UIS - Frontend Dev Server

echo.
echo ================================
echo   UIS - Frontend Dev Server
echo ================================
echo.

node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed.
    echo Please install from: https://nodejs.org
    pause
    exit /b 1
)

cd /d "%~dp0uis-frontend"

if not exist "node_modules" (
    echo Installing npm packages...
    npm install
    if %errorlevel% neq 0 (
        echo [ERROR] npm install failed.
        pause
        exit /b 1
    )
)

echo.
echo Starting frontend server...
echo Press Ctrl+C to stop.
echo.
echo ================================
echo   Frontend : http://localhost:3000
echo   API      : http://localhost:8000
echo ================================
echo.
npm run dev
