$ErrorActionPreference = 'Stop'

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$standalone = Join-Path $repoRoot '.next\standalone'
$staticFiles = Join-Path $repoRoot '.next\static'
$publicFiles = Join-Path $repoRoot 'public'
$runtimeRoot = Join-Path $repoRoot 'windows\runtime'
$runtimeApp = Join-Path $runtimeRoot 'app'

if (-not (Test-Path -LiteralPath (Join-Path $standalone 'server.js'))) {
    throw 'Next.js standalone output was not found. Run npm run build first.'
}

$resolvedRuntimeRoot = [System.IO.Path]::GetFullPath($runtimeRoot)
$resolvedRuntimeApp = [System.IO.Path]::GetFullPath($runtimeApp)
if (-not $resolvedRuntimeApp.StartsWith($resolvedRuntimeRoot + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw 'Refusing to modify a runtime path outside windows/runtime.'
}

if (Test-Path -LiteralPath $resolvedRuntimeApp) {
    Remove-Item -LiteralPath $resolvedRuntimeApp -Recurse -Force
}
New-Item -ItemType Directory -Path $resolvedRuntimeApp -Force | Out-Null

Get-ChildItem -LiteralPath $standalone -Force | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination $resolvedRuntimeApp -Recurse -Force
}

$targetStatic = Join-Path $resolvedRuntimeApp '.next\static'
New-Item -ItemType Directory -Path $targetStatic -Force | Out-Null
if (Test-Path -LiteralPath $staticFiles) {
    Get-ChildItem -LiteralPath $staticFiles -Force | ForEach-Object {
        Copy-Item -LiteralPath $_.FullName -Destination $targetStatic -Recurse -Force
    }
}

if (Test-Path -LiteralPath $publicFiles) {
    $publicEntries = Get-ChildItem -LiteralPath $publicFiles -Force
    if ($publicEntries.Count -gt 0) {
        $targetPublic = Join-Path $resolvedRuntimeApp 'public'
        New-Item -ItemType Directory -Path $targetPublic -Force | Out-Null
        $publicEntries | ForEach-Object {
            Copy-Item -LiteralPath $_.FullName -Destination $targetPublic -Recurse -Force
        }
    }
}

Write-Host 'Prepared the standalone offline application runtime.'
