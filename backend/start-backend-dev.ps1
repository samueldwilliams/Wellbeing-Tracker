# Backend development startup script - adds Node.js to PATH for this session
# Uses Node.js v24.11.1 (change the version below if needed)

$nodeVersion = "v24.11.1"
$nodePath = "$env:LOCALAPPDATA\nvm\$nodeVersion"

# Add Node.js to PATH for this session
if (Test-Path "$nodePath\node.exe") {
    $env:PATH = "$nodePath;$env:PATH"
    Write-Host "[OK] Using Node.js from: $nodePath" -ForegroundColor Green
    Write-Host "  Node version: $(node --version)" -ForegroundColor Green
    Write-Host "  npm version: $(npm --version)" -ForegroundColor Green
    Write-Host ""
    Write-Host "Starting backend server in development mode (with auto-reload)..." -ForegroundColor Cyan
    npm run dev
} else {
    Write-Host "[ERROR] Node.js not found at $nodePath" -ForegroundColor Red
    Write-Host "Available versions:" -ForegroundColor Yellow
    Get-ChildItem "$env:LOCALAPPDATA\nvm" -Directory | ForEach-Object { Write-Host "  - $($_.Name)" }
    exit 1
}

