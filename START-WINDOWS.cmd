@echo off
setlocal
pushd "%~dp0" || exit /b 1
where bun >nul 2>nul || goto nobun
echo Once Vite is ready, open http://127.0.0.1:4200 in your browser.
call bun run offline || goto failed
exit /b 0
:nobun
echo Bun was not found. Install Bun first using WINDOWS-SETUP.md.
:failed
pause
exit /b 1
