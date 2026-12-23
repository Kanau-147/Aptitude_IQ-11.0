@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js 24 LTS from https://nodejs.org and run this file again.
  pause
  exit /b 1
)
if not exist node_modules (
  call npm ci
  if errorlevel 1 goto failed
)
call npm run build
if errorlevel 1 goto failed
echo.
echo AptitudeIQ is starting. Open http://localhost:3000 in Chrome, Edge, or Brave.
echo Keep this window open while using the website. Press Ctrl+C to stop.
echo.
call npm start
pause
exit /b
:failed
echo Setup failed. Read the error above and check your Node version and internet connection.
pause
exit /b 1
