@echo off
rem Runs Off Record on this computer. Everything it needs stays in this folder.
setlocal
cd /d "%~dp0"
title Off Record
set "NODE=%~dp0.tools\node-v24.24.0-win-x64"
set "SHA=97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc"

if not exist .env.local (
  echo The settings file .env.local is missing from this folder.
  goto fail
)
if exist "%NODE%\node.exe" goto ready
echo Getting Node.js, which runs the app...
if not exist .tools mkdir .tools
curl.exe -fL -o .tools\node.zip https://nodejs.org/dist/v24.24.0/node-v24.24.0-win-x64.zip || goto fail
certutil -hashfile .tools\node.zip SHA256 | findstr /i "%SHA%" >nul
if errorlevel 1 (
  echo The Node.js download was damaged.
  del .tools\node.zip
  goto fail
)
tar.exe -xf .tools\node.zip -C .tools || goto fail
del .tools\node.zip

:ready
set "PATH=%NODE%;%PATH%"
set NEXT_TELEMETRY_DISABLED=1
if not exist .tools\installed (
  echo Installing the app. This happens once and can take a few minutes...
  call npm ci --ignore-scripts --no-audit --no-fund || goto fail
  call npm run build || goto fail
  echo done> .tools\installed
)
findstr /b "PRACTICE_PASSWORD=" .env.local >nul && start "Off Record practice friends" cmd /k npm run practice
start "" /min cmd /c "ping -n 5 127.0.0.1 >nul & start http://localhost:3000"
echo.
echo Off Record is at http://localhost:3000
echo Keep this window open while you play. Close it to stop.
call npm start -- -H localhost
:fail
echo.
echo Off Record has stopped. If that was a surprise, copy the messages above to Claude.
pause
