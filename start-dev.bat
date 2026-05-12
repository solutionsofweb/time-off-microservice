@echo off
REM Time-Off Microservice - Development Startup Script (Windows)
REM This script initializes and runs both the main service and mock HCM server

echo ================================
echo Time-Off Microservice Setup
echo ================================

REM Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo Error: Node.js is not installed
    exit /b 1
)

echo Node.js installed
echo.

REM Create data directory
if not exist "data" (
    echo Creating data directory...
    mkdir data
)

REM Check if node_modules exists
if not exist "node_modules" (
    echo Installing dependencies...
    call npm install --legacy-peer-deps
)

REM Create .env.local if it doesn't exist
if not exist ".env.local" (
    echo Creating .env.local from .env.example...
    copy .env.example .env.local
    echo Created .env.local ^(customize as needed^)
)

echo.
echo ================================
echo Starting Services
echo ================================
echo.
echo Starting Time-Off Microservice on http://localhost:3000...
echo Starting Mock HCM Server on http://localhost:3001...
echo.
echo Press Ctrl+C to stop all services
echo.

REM Start both services in separate windows
start "Time-Off Microservice" cmd /k npm run start:dev
start "Mock HCM Server" cmd /k node -r ts-node/register src/shared/utils/mock-hcm.server.ts

echo.
echo ================================
echo Services should be starting...
echo ================================
echo.
echo API Documentation: http://localhost:3000/api/docs
echo.
