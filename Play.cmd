@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo Install Node.js 22 or newer to host Faultline.
 pause
 exit /b 1
)
node -e "fetch('http://127.0.0.1:8787/health',{signal:AbortSignal.timeout(900)}).then(r=>r.json()).then(j=>process.exit(j.game==='Faultline'?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 (
 start "" http://127.0.0.1:8787
 exit /b
)
node "%~dp0server.mjs" --open
if errorlevel 1 pause
