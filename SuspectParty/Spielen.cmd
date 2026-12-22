@echo off
cd /d "%~dp0"
set "HOST=127.0.0.1"
set "PORT=3210"
where node >nul 2>nul
if errorlevel 1 set "PATH=%LOCALAPPDATA%\pi-node\current;%PATH%"
where node >nul 2>nul
if errorlevel 1 (
 echo Bitte Node.js 22.13 oder neuer installieren.
 pause
 exit /b 1
)
node server.js --open
if errorlevel 1 pause
