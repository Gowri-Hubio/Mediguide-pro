@echo off
title MediGuide Auth Servers

REM Kill any existing Node processes
taskkill /F /IM node.exe >nul 2>&1

REM Wait a moment
timeout /t 2 /nobreak

REM Open two separate terminal windows for backend and frontend
start "Backend Server" cmd /k "cd /d c:\Users\gzpri\Downloads\mediguide\mediguide\mediguide\auth && npm run dev"
timeout /t 3 /nobreak

start "Frontend Server" cmd /k "cd /d c:\Users\gzpri\Downloads\mediguide\mediguide\mediguide\auth-ui && npm run dev"

echo.
echo ✅ Both servers should now be starting...
echo Backend: http://localhost:5001
echo Frontend: http://localhost:3001
echo.
pause
