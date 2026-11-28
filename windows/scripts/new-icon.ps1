$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$assets = Join-Path $PSScriptRoot '..\assets'
$iconPath = Join-Path $assets 'InvoicePro.ico'
New-Item -ItemType Directory -Path $assets -Force | Out-Null

$size = 256
$bitmap = New-Object System.Drawing.Bitmap($size, $size)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.Clear([System.Drawing.Color]::Transparent)

$background = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(53, 99, 75))
$paper = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$ink = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(36, 73, 54), 9)
$accent = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(194, 138, 76))

$tile = New-Object System.Drawing.Drawing2D.GraphicsPath
$tile.AddArc(8, 8, 54, 54, 180, 90)
$tile.AddArc(194, 8, 54, 54, 270, 90)
$tile.AddArc(194, 194, 54, 54, 0, 90)
$tile.AddArc(8, 194, 54, 54, 90, 90)
$tile.CloseFigure()
$graphics.FillPath($background, $tile)

$document = [System.Drawing.Point[]]@(
    [System.Drawing.Point]::new(72, 48),
    [System.Drawing.Point]::new(145, 48),
    [System.Drawing.Point]::new(185, 88),
    [System.Drawing.Point]::new(185, 203),
    [System.Drawing.Point]::new(72, 203)
)
$graphics.FillPolygon($paper, $document)
$graphics.DrawLine($ink, 145, 48, 145, 88)
$graphics.DrawLine($ink, 145, 88, 185, 88)
$graphics.FillRectangle($accent, 89, 113, 8, 57)
$graphics.DrawLine($ink, 111, 127, 160, 127)
$graphics.DrawLine($ink, 111, 155, 160, 155)
$graphics.DrawLine($ink, 111, 183, 147, 183)

$handle = $bitmap.GetHicon()
$icon = [System.Drawing.Icon]::FromHandle($handle)
$stream = [System.IO.File]::Create($iconPath)
try { $icon.Save($stream) } finally { $stream.Dispose() }

$graphics.Dispose()
$bitmap.Dispose()
$background.Dispose()
$paper.Dispose()
$ink.Dispose()
$accent.Dispose()
$tile.Dispose()
$icon.Dispose()
Write-Host "Created $iconPath"
