$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backend = Join-Path $root 'backend'
$frontend = Join-Path $root 'frontend'

$backendCommand = "Set-Location '$backend'; if (!(Test-Path '.venv')) { py -3.11 -m venv .venv }; & '.\.venv\Scripts\Activate.ps1'; python -m pip install -r requirements.txt; python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000"
$frontendCommand = "Set-Location '$frontend'; if (!(Test-Path 'node_modules')) { npm install }; npm run dev"
Start-Process powershell -ArgumentList '-NoExit','-ExecutionPolicy','Bypass','-Command',$backendCommand
Start-Sleep -Seconds 2
Start-Process powershell -ArgumentList '-NoExit','-ExecutionPolicy','Bypass','-Command',$frontendCommand
Write-Host 'LegalMate AI is starting. Backend: http://127.0.0.1:8000/docs | Frontend: http://127.0.0.1:5173' -ForegroundColor Green
