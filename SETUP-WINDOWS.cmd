@echo off
setlocal
pushd "%~dp0" || exit /b 1
where bun >nul 2>nul || goto nobun
call bun install --frozen-lockfile || goto failed
call bun run offline:setup || goto failed
echo Setup complete. Open START-WINDOWS.cmd next.
pause
exit /b 0
:nobun
echo Bun was not found. Install Bun first using WINDOWS-SETUP.md.
:failed
pause
exit /b 1
