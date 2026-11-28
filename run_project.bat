@echo off
title Warehouse Management System Launcher
echo ===================================================
echo   Starting AERO Warehouse Management System
echo ===================================================

echo [1/3] Ensuring clean ports on 8000 and 3000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8000 "') do taskkill /f /pid %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000 "') do taskkill /f /pid %%a >nul 2>&1

echo [2/3] Starting Django REST API on port 8000...
start "Warehouse API Server (Port 8000)" cmd /k "cd /d C:\Users\amrit\OneDrive\Desktop\Project\warehouse-api && .\.venv\Scripts\python.exe manage.py runserver 0.0.0.0:8000"

echo [3/3] Starting React UI Server on port 3000...
start "Warehouse UI Server (Port 3000)" cmd /k "cd /d C:\Users\amrit\OneDrive\Desktop\Project\warehouse-ui && node node_modules\vite\bin\vite.js --port 3000 --host 0.0.0.0"

echo Waiting 3 seconds for services to initialize...
timeout /t 3 /nobreak >nul

echo Opening browser at http://localhost:3000 ...
start http://localhost:3000

echo ===================================================
echo   Services are running!
echo   Frontend: http://localhost:3000
echo   Backend:  http://localhost:8000
echo ===================================================
