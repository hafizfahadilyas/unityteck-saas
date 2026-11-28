@echo off
cd /d "%~dp0.."
echo [DEPLOY] BOTH hostings ultra-fast delta (flowers + central)...
call npm run deploy:fast
echo EXIT=%ERRORLEVEL%
pause
