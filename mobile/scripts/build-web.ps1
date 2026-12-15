$ErrorActionPreference = "Stop"

$RootDir = (Resolve-Path "$PSScriptRoot\..\..").Path
$AppDir = Join-Path $RootDir "app"
$WebBuildDir = Join-Path $RootDir "build\web"
$DistDir = Join-Path $AppDir "dist"

$DevNode = "C:\Users\CSS\AppData\Local\Programs\dev-tools\node"
if (Test-Path $DevNode) {
  $env:PATH = "$DevNode;$env:PATH"
}

Write-Host "==> 1. Building WorkConnect web bundle..." -ForegroundColor Cyan
Push-Location $AppDir
try {
  npm.cmd run build
  if ($LASTEXITCODE -ne 0) {
    throw "npm run build failed with exit code $LASTEXITCODE"
  }
} finally {
  Pop-Location
}

Write-Host "==> 2. Syncing output to $WebBuildDir..." -ForegroundColor Cyan
if (Test-Path $WebBuildDir) {
  Remove-Item -Path $WebBuildDir -Recurse -Force
}
New-Item -ItemType Directory -Path $WebBuildDir -Force | Out-Null
Copy-Item -Path "$DistDir\*" -Destination $WebBuildDir -Recurse -Force

Write-Host "==> Web build ready at: $WebBuildDir" -ForegroundColor Green
