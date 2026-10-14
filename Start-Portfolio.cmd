@echo off
setlocal
cd /d "%~dp0"

rem Prefer a standard Node.js installation, then the existing Codex runtime.
where node >nul 2>nul
if %errorlevel% equ 0 (
  node scripts\serve.mjs
  goto :end
)

set "PORTFOLIO_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if exist "%PORTFOLIO_NODE%" (
  "%PORTFOLIO_NODE%" scripts\serve.mjs
  goto :end
)

echo Node.js 20 or later is required. Install it from https://nodejs.org
pause
:end
endlocal
