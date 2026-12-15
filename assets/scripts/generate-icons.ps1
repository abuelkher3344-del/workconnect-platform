$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Drawing

$RootDir = (Resolve-Path "$PSScriptRoot\..\..").Path
$AppIconsDir = Join-Path $RootDir "app\public\icons"
$BrandDir = Join-Path $RootDir "assets\brand"
$StoreDir = Join-Path $RootDir "assets\store"

New-Item -ItemType Directory -Path $AppIconsDir -Force | Out-Null
New-Item -ItemType Directory -Path $BrandDir -Force | Out-Null
New-Item -ItemType Directory -Path $StoreDir -Force | Out-Null

function New-RoundedRectPath {
  param(
    [float]$X,
    [float]$Y,
    [float]$Width,
    [float]$Height,
    [float]$Radius
  )
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $Radius * 2
  $path.AddArc($X, $Y, $d, $d, 180, 90)
  $path.AddArc($X + $Width - $d, $Y, $d, $d, 270, 90)
  $path.AddArc($X + $Width - $d, $Y + $Height - $d, $d, $d, 0, 90)
  $path.AddArc($X, $Y + $Height - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

function Render-BrandIcon {
  param(
    [int]$Size,
    [string]$OutPath,
    [bool]$Maskable = $false
  )

  $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

  $teal = [System.Drawing.Color]::FromArgb(255, 15, 107, 117)
  $tealDark = [System.Drawing.Color]::FromArgb(255, 11, 82, 90)
  $gold = [System.Drawing.Color]::FromArgb(255, 224, 177, 90)
  $white = [System.Drawing.Color]::FromArgb(255, 255, 255, 255)
  $subtleWhite = [System.Drawing.Color]::FromArgb(40, 255, 255, 255)

  $g.Clear([System.Drawing.Color]::Transparent)

  if ($Maskable) {
    $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
      (New-Object System.Drawing.Point(0, 0)),
      (New-Object System.Drawing.Point($Size, $Size)),
      $teal,
      $tealDark
    )
    $g.FillRectangle($bgBrush, 0, 0, $Size, $Size)
    $bgBrush.Dispose()
  } else {
    $bgPath = New-RoundedRectPath -X 0 -Y 0 -Width $Size -Height $Size -Radius ($Size * 0.22)
    $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
      (New-Object System.Drawing.Point(0, 0)),
      (New-Object System.Drawing.Point($Size, $Size)),
      $teal,
      $tealDark
    )
    $g.FillPath($bgBrush, $bgPath)
    $bgBrush.Dispose()
    $bgPath.Dispose()

    $frameInset = $Size * 0.07
    $framePath = New-RoundedRectPath -X $frameInset -Y $frameInset -Width ($Size - 2 * $frameInset) -Height ($Size - 2 * $frameInset) -Radius ($Size * 0.17)
    $framePen = New-Object System.Drawing.Pen($subtleWhite, [Math]::Max(2.0, $Size * 0.008))
    $g.DrawPath($framePen, $framePath)
    $framePen.Dispose()
    $framePath.Dispose()
  }

  # Scale inner mark (slightly more compact for maskable safe zone)
  $scale = if ($Maskable) { 0.78 } else { 1.0 }
  $cx = $Size / 2.0
  $cy = $Size / 2.0

  $strokeW = [Math]::Max(4.0, $Size * 0.052 * $scale)

  # Top gold handle arch
  $handleW = $Size * 0.16 * $scale
  $handleH = $Size * 0.18 * $scale
  $handleX = $cx - ($handleW / 2.0)
  $handleY = $cy - ($Size * 0.20 * $scale)

  $goldPen = New-Object System.Drawing.Pen($gold, $strokeW)
  $goldPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $goldPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $g.DrawArc($goldPen, [float]$handleX, [float]$handleY, [float]$handleW, [float]$handleH, 180, 180)
  $g.DrawLine($goldPen, [float]$handleX, [float]($handleY + $handleH / 2.0), [float]$handleX, [float]($cy - $Size * 0.06 * $scale))
  $g.DrawLine($goldPen, [float]($handleX + $handleW), [float]($handleY + $handleH / 2.0), [float]($handleX + $handleW), [float]($cy - $Size * 0.06 * $scale))
  $goldPen.Dispose()

  # Briefcase / link capsule body
  $bodyW = $Size * 0.36 * $scale
  $bodyH = $Size * 0.25 * $scale
  $bodyX = $cx - ($bodyW / 2.0)
  $bodyY = $cy - ($Size * 0.06 * $scale)
  $bodyPath = New-RoundedRectPath -X $bodyX -Y $bodyY -Width $bodyW -Height $bodyH -Radius ($bodyH / 2.0)

  $whitePen = New-Object System.Drawing.Pen($white, $strokeW)
  $g.DrawPath($whitePen, $bodyPath)
  $whitePen.Dispose()
  $bodyPath.Dispose()

  # Center dot
  $dotR = $Size * 0.045 * $scale
  $dotBrush = New-Object System.Drawing.SolidBrush($white)
  $g.FillEllipse($dotBrush, [float]($cx - $dotR), [float]($bodyY + $bodyH / 2.0 - $dotR), [float]($dotR * 2), [float]($dotR * 2))
  $dotBrush.Dispose()

  $g.Dispose()
  $bmp.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

$icon192 = Join-Path $AppIconsDir "icon-192.png"
$icon512 = Join-Path $AppIconsDir "icon-512.png"
$icon512Mask = Join-Path $AppIconsDir "icon-512-maskable.png"

Render-BrandIcon -Size 192 -OutPath $icon192 -Maskable $false
Render-BrandIcon -Size 512 -OutPath $icon512 -Maskable $false
Render-BrandIcon -Size 512 -OutPath $icon512Mask -Maskable $true

Copy-Item -Path $icon512 -Destination (Join-Path $BrandDir "icon-512.png") -Force
Copy-Item -Path $icon512 -Destination (Join-Path $StoreDir "icon-512.png") -Force

Write-Output "Generated PNG icons:"
Get-Item $icon192, $icon512, $icon512Mask | Select-Object FullName, Length
