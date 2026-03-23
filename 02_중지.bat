@echo off
title UIS - Stop Server

echo.
echo ================================
echo   UIS - Stop Server
echo ================================
echo.

cd /d "%~dp0uis-backend"
docker-compose down

echo.
echo Server stopped. (Data is preserved)
echo.
pause
