@echo off
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Setup.ps1" %*
set "setupExit=%ERRORLEVEL%"
echo.
if not "%setupExit%"=="0" echo Setup stopped. See the error above.
pause
exit /b %setupExit%
