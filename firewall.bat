@echo off
title Brodske sape - firewall
rem Propusti port 3000 da se drugi u lokalnoj mrezi mogu spojiti. Pokreni kao administrator.
net session >nul 2>&1
if errorlevel 1 (
  echo.
  echo  Ovu datoteku pokreni kao administrator: desni klik ^> Pokreni kao administrator.
  echo.
  pause
  exit /b 1
)
netsh advfirewall firewall delete rule name="Brodske sape" >nul 2>&1
netsh advfirewall firewall add rule name="Brodske sape" dir=in action=allow protocol=TCP localport=3000 profile=private,domain
echo.
echo  Gotovo. Port 3000 je otvoren za kucnu (privatnu) mrezu.
pause
