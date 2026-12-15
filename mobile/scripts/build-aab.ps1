$ErrorActionPreference = "Stop"

$RootDir = (Resolve-Path "$PSScriptRoot\..\..").Path
$TwaDir = Join-Path $RootDir "mobile\twa"
$KeystorePath = Join-Path $RootDir "signing\keys\android.keystore"
$OutputAabDir = Join-Path $RootDir "build\releases\aab"
$ManifestTemplate = Join-Path $TwaDir "twa-manifest.template.json"
$ManifestActive = Join-Path $TwaDir "twa-manifest.json"

$DevToolsRoot = "C:\Users\CSS\AppData\Local\Programs\dev-tools"
$env:JAVA_HOME = "$DevToolsRoot\jdk17"
$env:ANDROID_HOME = "$DevToolsRoot\android-sdk"
$env:PATH = "$DevToolsRoot\node;$env:JAVA_HOME\bin;$env:ANDROID_HOME\cmdline-tools\latest\bin;$env:PATH"

Write-Host "==> Checking toolchain..." -ForegroundColor Cyan
if (-not (Get-Command bubblewrap.cmd -ErrorAction SilentlyContinue)) {
  throw "bubblewrap.cmd not found in PATH ($DevToolsRoot\node)."
}
if (-not (Test-Path $KeystorePath)) {
  Write-Host "ERROR: Signing keystore not found at: $KeystorePath" -ForegroundColor Red
  Write-Host "Create one locally using keytool before exporting AAB:" -ForegroundColor Yellow
  Write-Host "  keytool -genkey -v -keystore `"$KeystorePath`" -alias workconnect -keyalg RSA -keysize 2048 -validity 10000" -ForegroundColor Gray
  exit 1
}

if (-not (Test-Path $ManifestActive)) {
  Copy-Item -Path $ManifestTemplate -Destination $ManifestActive
  Write-Host "Created $ManifestActive from template. Verify 'host' and 'startUrl' match your HTTPS deployment." -ForegroundColor Yellow
}

New-Item -ItemType Directory -Path $OutputAabDir -Force | Out-Null

Push-Location $TwaDir
try {
  Write-Host "==> Running Bubblewrap update & build..." -ForegroundColor Cyan
  bubblewrap.cmd update
  if ($LASTEXITCODE -ne 0) { throw "bubblewrap update failed." }

  bubblewrap.cmd build
  if ($LASTEXITCODE -ne 0) { throw "bubblewrap build failed." }

  $AabFile = Get-ChildItem -Path $TwaDir -Filter "*.aab" -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($AabFile) {
    $DestAab = Join-Path $OutputAabDir "workconnect-release.aab"
    Copy-Item -Path $AabFile.FullName -Destination $DestAab -Force
    Write-Host "==> Signed AAB exported to: $DestAab" -ForegroundColor Green
  } else {
    Write-Host "Build completed, check $TwaDir for generated bundle files." -ForegroundColor Yellow
  }
} finally {
  Pop-Location
}
