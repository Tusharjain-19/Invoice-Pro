$ErrorActionPreference = 'Stop'

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\\..')).Path
Push-Location $repoRoot
try {
    $env:NEXT_TELEMETRY_DISABLED = '1'

    Write-Host ''
    Write-Host '============================================='
    Write-Host '  InvoicePro Windows Installer Build'
    Write-Host '  Free & Open Source — MIT License'
    Write-Host '============================================='
    Write-Host ''

    # Step 1: Install frontend dependencies
    Write-Host '[1/6] Installing frontend dependencies...'
    npm ci --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw 'Frontend dependency installation failed.' }

    # Step 2: Install Windows/Electron dependencies
    Write-Host '[2/6] Installing Windows desktop dependencies...'
    npm install --prefix windows --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw 'Windows installer dependency installation failed.' }

    # Step 3: Build the Next.js application (standalone output)
    Write-Host '[3/6] Building the offline web application...'
    npm run build
    if ($LASTEXITCODE -ne 0) { throw 'The offline web application build failed.' }

    # Step 4: Prepare standalone runtime for packaging
    Write-Host '[4/6] Preparing the standalone offline runtime...'
    & (Join-Path $PSScriptRoot 'prepare-runtime.ps1')
    if ($LASTEXITCODE -ne 0) { throw 'Preparing the offline runtime failed.' }

    # Step 5: Generate application icon and installer sidebar
    Write-Host '[5/6] Creating Windows application assets...'
    & (Join-Path $PSScriptRoot 'new-icon.ps1')
    if ($LASTEXITCODE -ne 0) { throw 'Creating the Windows application icon failed.' }
    & (Join-Path $PSScriptRoot 'create-sidebar-bitmap.ps1')
    if ($LASTEXITCODE -ne 0) { throw 'Creating the installer sidebar bitmap failed.' }

    # Step 6: Build NSIS installer with electron-builder
    Write-Host '[6/6] Building the Windows NSIS installer...'
    npm --prefix windows run dist
    if ($LASTEXITCODE -ne 0) { throw 'The Windows installer build failed.' }

    Write-Host ''
    Write-Host '============================================='
    Write-Host '  Build complete!'
    Write-Host "  Installer: $repoRoot\dist"
    Write-Host '============================================='
    Write-Host ''
}
finally {
    Pop-Location
}
