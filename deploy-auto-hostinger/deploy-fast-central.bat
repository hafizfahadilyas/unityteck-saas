@echo off
cd /d "%~dp0.."
echo [DEPLOY] Central ultra-fast delta...
call npm run deploy:fast:central
echo EXIT=%ERRORLEVEL%
pause
