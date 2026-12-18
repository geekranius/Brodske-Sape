@echo off
title Brodske sape - server
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js nije instaliran.
  echo  Instaliraj ga s https://nodejs.org  (LTS verzija) i pokreni ovu datoteku ponovno.
  echo.
  pause
  exit /b 1
)
echo.
echo  Pokrecem Brodske sape...
echo  Browser ce se otvoriti sam. Za prekid pritisni Ctrl+C.
echo.
start "" cmd /c "timeout /t 2 >nul & start http://localhost:3000"
node server.mjs
echo.
echo  Server je zaustavljen.
pause
