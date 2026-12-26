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

set "CLOUDFLARED=cloudflared"
where cloudflared >nul 2>nul && goto have_cloudflared
if exist "%ProgramFiles(x86)%\cloudflared\cloudflared.exe" (
  set "CLOUDFLARED=%ProgramFiles(x86)%\cloudflared\cloudflared.exe"
  goto have_cloudflared
)

echo Downloading cloudflared...
if not exist "tools" mkdir "tools"
curl -L -o "tools\cloudflared.exe" "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe"
if errorlevel 1 goto download_failed
set "CLOUDFLARED=tools\cloudflared.exe"

:have_cloudflared
set "PORT=8000"
echo Starting SpectralVision-Game server...
start "SpectralVision-Game Server" /min cmd /c "node server.js"
ping -n 3 127.0.0.1 >nul

echo Starting a temporary Cloudflare link.
echo Keep this window open while your friends use the game.
echo Share the https://....trycloudflare.com link shown below.
echo.
"%CLOUDFLARED%" tunnel --url http://localhost:8000
echo.
echo Tunnel closed. Close the minimized "SpectralVision-Game Server" window to stop the server.
pause
exit /b 0

:download_failed
echo Could not download cloudflared. Check your internet connection and try again.
pause
exit /b 1
