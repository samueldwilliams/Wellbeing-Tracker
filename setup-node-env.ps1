# Project-wide Node.js environment setup script
# Run this script to add Node.js to PATH for the current PowerShell session
# Usage: . .\setup-node-env.ps1

$nodeVersion = "v24.11.1"
$nodePath = "$env:LOCALAPPDATA\nvm\$nodeVersion"

if (Test-Path "$nodePath\node.exe") {
    $env:PATH = "$nodePath;$env:PATH"
    Write-Host "[OK] Node.js environment configured" -ForegroundColor Green
    Write-Host "  Node.js path: $nodePath" -ForegroundColor Gray
    Write-Host "  Node version: $(node --version)" -ForegroundColor Gray
    Write-Host "  npm version: $(npm --version)" -ForegroundColor Gray
    Write-Host ""
    Write-Host "You can now use 'npm' and 'node' commands in this terminal session." -ForegroundColor Cyan
} else {
    Write-Host "[ERROR] Node.js not found at $nodePath" -ForegroundColor Red
    Write-Host ""
    Write-Host "Available Node.js versions:" -ForegroundColor Yellow
    $versions = Get-ChildItem "$env:LOCALAPPDATA\nvm" -Directory -ErrorAction SilentlyContinue
    if ($versions) {
        $versions | ForEach-Object { Write-Host "  - $($_.Name)" }
        Write-Host ""
        Write-Host "To use a different version, edit this script and change the nodeVersion variable" -ForegroundColor Yellow
    } else {
        Write-Host "  No Node.js versions found in nvm directory" -ForegroundColor Red
    }
}

