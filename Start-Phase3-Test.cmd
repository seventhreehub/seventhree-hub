@echo off
setlocal
cd /d "%~dp0"
title SevenThree Hub Phase 3 Test

if not exist "phase3-test-settings.local.json" (
    echo Phase 3 test settings are missing.
    echo Extract the full SevenThree Hub Phase 3 test kit and start it from the extracted folder.
    pause
    exit /b 1
)

where node.exe >nul 2>nul
if errorlevel 1 goto installNode
node -e "process.exit(Number(process.versions.node.split('.')[0]) < 22 ? 1 : 0)"
if errorlevel 1 goto installNode
where npm.cmd >nul 2>nul
if errorlevel 1 goto installNode

echo Installing the required app packages. This may take a few minutes.
call npm.cmd ci --no-audit --no-fund
if errorlevel 1 goto failed

call npm.cmd run start:phase3
if errorlevel 1 goto failed
exit /b 0

:installNode
echo Install Node.js 22 LTS from https://nodejs.org/en/download, then reopen this file.
pause
exit /b 1

:failed
echo.
echo The test app did not start. Keep this window open and share the last error shown.
pause
exit /b 1
