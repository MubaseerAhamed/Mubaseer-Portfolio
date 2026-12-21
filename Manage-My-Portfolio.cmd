@echo off
setlocal
cd /d "%~dp0" || goto failed
where node.exe >nul 2>&1 || (echo Node.js is required. & goto failed)
where npm.cmd >nul 2>&1 || (echo npm.cmd is required. & goto failed)
where gh.exe >nul 2>&1 || (echo GitHub CLI is required. & goto failed)
node manage\launch.mjs
if errorlevel 1 goto failed
exit /b 0
:failed
echo Portfolio Manager could not start.
pause
exit /b 1
