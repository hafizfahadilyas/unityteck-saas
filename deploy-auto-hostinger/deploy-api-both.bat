@echo off
cd /d "%~dp0.."
echo [DEPLOY] API hotfiles BOTH (flowers + central)...
call npm run deploy:api
echo EXIT=%ERRORLEVEL%
pause
