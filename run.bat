@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install it from https://nodejs.org and try again.
  pause
  exit /b 1
)

if not exist "node_modules\sqlite3" (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo npm install failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)

set "PORT=8000"
echo Starting SpectralVision-Game on http://localhost:8000
echo Keep this window open. Press Ctrl+C to stop the server.
start "" /b cmd /c "ping -n 4 127.0.0.1 >nul & start http://localhost:8000"
node server.js
pause
