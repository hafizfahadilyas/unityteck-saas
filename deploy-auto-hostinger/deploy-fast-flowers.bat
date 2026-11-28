@echo off
cd /d "%~dp0.."
echo [DEPLOY] Flowers ultra-fast delta...
call npm run deploy:fast:flowers
echo EXIT=%ERRORLEVEL%
pause
