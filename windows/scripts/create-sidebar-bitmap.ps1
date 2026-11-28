$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

# NSIS sidebar bitmap must be exactly 164x314 pixels, 24-bit BMP
$width  = 164
$height = 314
$assets = Join-Path $PSScriptRoot '..\assets'
$bmpPath = Join-Path $assets 'installer-sidebar.bmp'
New-Item -ItemType Directory -Path $assets -Force | Out-Null

$bitmap = New-Object System.Drawing.Bitmap($width, $height, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

# Background gradient — dark green to slightly lighter green
$topColor    = [System.Drawing.Color]::FromArgb(28, 56, 41)
$bottomColor = [System.Drawing.Color]::FromArgb(53, 99, 75)
$gradientRect = New-Object System.Drawing.Rectangle(0, 0, $width, $height)
$gradient = New-Object System.Drawing.Drawing2D.LinearGradientBrush($gradientRect, $topColor, $bottomColor, [System.Drawing.Drawing2D.LinearGradientMode]::Vertical)
$graphics.FillRectangle($gradient, $gradientRect)

# Gold accent stripe at bottom
$gold = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(194, 138, 76))
$graphics.FillRectangle($gold, 0, 304, $width, 10)

# White document icon in center
$white = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$docX = 52; $docY = 60; $docW = 60; $docH = 75; $foldSize = 16
$docPath = New-Object System.Drawing.Drawing2D.GraphicsPath
$docPath.AddLine($docX, $docY, $docX + $docW - $foldSize, $docY)
$docPath.AddLine($docX + $docW - $foldSize, $docY, $docX + $docW, $docY + $foldSize)
$docPath.AddLine($docX + $docW, $docY + $foldSize, $docX + $docW, $docY + $docH)
$docPath.AddLine($docX + $docW, $docY + $docH, $docX, $docY + $docH)
$docPath.CloseFigure()
$graphics.FillPath($white, $docPath)

# Lines on the document
$linePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(53, 99, 75), 2.5)
$graphics.DrawLine($linePen, $docX + 10, $docY + 25, $docX + $docW - 15, $docY + 25)
$graphics.DrawLine($linePen, $docX + 10, $docY + 37, $docX + $docW - 15, $docY + 37)
$graphics.DrawLine($linePen, $docX + 10, $docY + 49, $docX + $docW - 25, $docY + 49)

# App name text
$titleFont = New-Object System.Drawing.Font("Segoe UI", 15, [System.Drawing.FontStyle]::Bold)
$textBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$titleFormat = New-Object System.Drawing.StringFormat
$titleFormat.Alignment = [System.Drawing.StringAlignment]::Center
$titleRect = New-Object System.Drawing.RectangleF(0, 155, $width, 30)
$graphics.DrawString("InvoicePro", $titleFont, $textBrush, $titleRect, $titleFormat)

# Subtitle
$subtitleFont = New-Object System.Drawing.Font("Segoe UI", 8, [System.Drawing.FontStyle]::Regular)
$subtitleRect = New-Object System.Drawing.RectangleF(0, 185, $width, 40)
$graphics.DrawString("Free Offline GST Billing`nand Inventory Manager", $subtitleFont, $textBrush, $subtitleRect, $titleFormat)

# Version text at bottom
$versionFont = New-Object System.Drawing.Font("Segoe UI", 7, [System.Drawing.FontStyle]::Regular)
$dimBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(180, 255, 255, 255))
$versionRect = New-Object System.Drawing.RectangleF(0, 280, $width, 20)
$graphics.DrawString("Open Source - MIT License", $versionFont, $dimBrush, $versionRect, $titleFormat)

# Save
$bitmap.Save($bmpPath, [System.Drawing.Imaging.ImageFormat]::Bmp)

# Cleanup
$graphics.Dispose(); $bitmap.Dispose(); $gradient.Dispose()
$gold.Dispose(); $white.Dispose(); $docPath.Dispose()
$linePen.Dispose(); $titleFont.Dispose(); $textBrush.Dispose()
$subtitleFont.Dispose(); $versionFont.Dispose(); $dimBrush.Dispose()
$titleFormat.Dispose()

Write-Host "Created installer sidebar: $bmpPath"

