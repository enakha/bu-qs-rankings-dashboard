@echo off
rem Starts the QS Rankings Dashboard (if it is not already running) and opens it in the browser.
cd /d "%~dp0"
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 4173 -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"
if errorlevel 1 (
  if not exist "dist\index.html" call npm run build
  start "QS Dashboard server - close this window to stop" /min node src/server.mjs
  timeout /t 2 /nobreak >nul
)
start "" http://127.0.0.1:4173
