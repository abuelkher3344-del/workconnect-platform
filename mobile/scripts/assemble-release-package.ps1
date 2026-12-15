$ErrorActionPreference = "Stop"

$RootDir = (Resolve-Path "$PSScriptRoot\..\..").Path
$PackageDir = Join-Path $RootDir "final-release-package"
$WebBuildDir = Join-Path $RootDir "build\web"
$ServerDir = Join-Path $RootDir "server"
$ServerDistDir = Join-Path $ServerDir "dist"
$AabDir = Join-Path $RootDir "build\releases\aab"
$AabFile = Join-Path $AabDir "workconnect-release.aab"
$ApkFile = Join-Path $AabDir "workconnect-release.apk"
$AssetLinksSrc = Join-Path $RootDir "app\public\.well-known\assetlinks.json"
$MetadataSrc = Join-Path $RootDir "بيانات التطبيق الكاملة\app-metadata.json"

foreach ($reqPath in @($WebBuildDir, $ServerDistDir, $AabFile, $ApkFile, $AssetLinksSrc)) {
  if (-not (Test-Path $reqPath)) {
    throw "Missing required build output: $reqPath. Run server:build, build-web.ps1, and build-aab.ps1 first."
  }
}

Write-Host "==> Preparing clean final-release-package at $PackageDir..." -ForegroundColor Cyan
if (Test-Path $PackageDir) {
  Remove-Item -Path $PackageDir -Recurse -Force
}

$PkgWeb = Join-Path $PackageDir "web"
$PkgServer = Join-Path $PackageDir "server"
$PkgServerDist = Join-Path $PkgServer "dist"
$PkgAndroid = Join-Path $PackageDir "android"
$PkgWellKnown = Join-Path $PackageDir "well-known"
$PkgStore = Join-Path $PackageDir "store-assets"

foreach ($d in @($PkgWeb, $PkgServer, $PkgServerDist, $PkgAndroid, $PkgWellKnown, $PkgStore)) {
  New-Item -ItemType Directory -Path $d -Force | Out-Null
}

# 1. Copy production Web/PWA bundle
Copy-Item -Path "$WebBuildDir\*" -Destination $PkgWeb -Recurse -Force

# 2. Copy compiled Server runtime files (NO server/.env or local DB copied here!)
Copy-Item -Path "$ServerDistDir\*" -Destination $PkgServerDist -Recurse -Force
Copy-Item -Path (Join-Path $ServerDir "package.json") -Destination $PkgServer -Force
Copy-Item -Path (Join-Path $ServerDir "package-lock.json") -Destination $PkgServer -Force
Copy-Item -Path (Join-Path $ServerDir ".env.example") -Destination $PkgServer -Force

# 3. Copy signed Android AAB & APK + public SHA-256 fingerprint
Copy-Item -Path $AabFile -Destination $PkgAndroid -Force
Copy-Item -Path $ApkFile -Destination $PkgAndroid -Force

$MetaJson = [System.IO.File]::ReadAllText($MetadataSrc, [System.Text.UTF8Encoding]::new($false)) | ConvertFrom-Json
$FingerprintText = @"
Package ID: $($MetaJson.packageId)
Version: $($MetaJson.version) (versionCode $($MetaJson.versionCode))
Key Alias: $($MetaJson.keyAlias)
SHA-256 Certificate Fingerprint: $($MetaJson.sha256Fingerprint)
"@
[System.IO.File]::WriteAllText((Join-Path $PkgAndroid "sha256-fingerprint.txt"), $FingerprintText, [System.Text.UTF8Encoding]::new($false))

# 4. Copy Digital Asset Links & Store Assets
Copy-Item -Path $AssetLinksSrc -Destination (Join-Path $PkgWellKnown "assetlinks.json") -Force
Copy-Item -Path (Join-Path $RootDir "app\public\icons\icon-512.png") -Destination $PkgStore -Force
Copy-Item -Path (Join-Path $RootDir "app\public\icons\icon-512-maskable.png") -Destination $PkgStore -Force
Copy-Item -Path (Join-Path $RootDir "assets\store\store-listing-ar-en.md") -Destination $PkgStore -Force

# 5. Compute file sizes and SHA-256 hashes for RELEASE-MANIFEST.json
$PkgAab = Join-Path $PkgAndroid "workconnect-release.aab"
$PkgApk = Join-Path $PkgAndroid "workconnect-release.apk"
$PkgIndexHtml = Join-Path $PkgWeb "index.html"
$PkgServerEntry = Join-Path $PkgServerDist "index.js"

function Get-ArtifactMeta([string]$FilePath, [string]$RelPath) {
  $item = Get-Item $FilePath
  $hash = (Get-FileHash -Path $FilePath -Algorithm SHA256).Hash.ToLowerInvariant()
  return [ordered]@{
    path = $RelPath
    bytes = $item.Length
    sha256 = $hash
  }
}

$ReleaseManifest = [ordered]@{
  appName = $MetaJson.appNameAr
  packageId = $MetaJson.packageId
  version = $MetaJson.version
  versionCode = $MetaJson.versionCode
  assembledAt = (Get-Date -Format "o")
  signingSha256Fingerprint = $MetaJson.sha256Fingerprint
  artifacts = [ordered]@{
    androidAab = Get-ArtifactMeta $PkgAab "android/workconnect-release.aab"
    androidApk = Get-ArtifactMeta $PkgApk "android/workconnect-release.apk"
    webEntry = Get-ArtifactMeta $PkgIndexHtml "web/index.html"
    serverEntry = Get-ArtifactMeta $PkgServerEntry "server/dist/index.js"
    assetLinks = Get-ArtifactMeta (Join-Path $PkgWellKnown "assetlinks.json") "well-known/assetlinks.json"
  }
}

[System.IO.File]::WriteAllText(
  (Join-Path $PackageDir "RELEASE-MANIFEST.json"),
  ($ReleaseManifest | ConvertTo-Json -Depth 6),
  [System.Text.UTF8Encoding]::new($false)
)

# 6. Write concise Arabic deployment guide inside final-release-package
$GuideText = @"
# دليل النشر والتشغيل النهائي — منصة وصلة عمل (WorkConnect v$($MetaJson.version))

## محتويات هذه الحزمة المجمّعة
- ``android/workconnect-release.aab`` — حزمة Google Play النهائية الموقّعة.
- ``android/workconnect-release.apk`` — نسخة APK الموقّعة للاختبار المباشر على أندرويد.
- ``web/`` — نسخة الويب وPWA الكاملة الجاهزة للرفع على أي استضافة HTTPS.
- ``server/`` — ملفات الخادم الخلفي المترجمة (``dist/``) جاهزة للتشغيل على Node.js 22.
- ``well-known/assetlinks.json`` — ملف الربط الرقمي للتحقق من تطبيق الأندرويد على النطاق.
- ``store-assets/`` — أيقونات المتجر (512x512 وMaskable) ونصوص المتجر العربية والإنجليزية.
- ``RELEASE-MANIFEST.json`` — بيان الأحجام وبصمات SHA-256 لكل مخرج نهائي.

## أين توجد الملفات السرية المحلية (غير مدمجة هنا لأغراض الأمان)؟
- مفتاح التوقيع: ``D:\Projects\WorkConnectPlatform\signing\keys\android.keystore``
- ملف بيئة الخادم الفعلي: ``D:\Projects\WorkConnectPlatform\server\.env``
- بيانات الدخول والمفاتيح الاحتياطية: ``D:\Projects\WorkConnectPlatform\بيانات التطبيق الكاملة\الكلمات السرية ومفاتيح التحديثات المستقبلية\``

## خطوات الرفع والتشغيل
1. **تشغيل الخادم الخلفي:** انسخ ``server/`` مع ملف ``server\.env`` (بعد وضع ``TELEGRAM_BOT_TOKEN`` و``TELEGRAM_ADMIN_CHAT_ID``) ثم نفّذ ``npm install --omit=dev`` و``node dist/index.js``.
2. **نشر الويب:** ارفع محتويات ``web/`` على استضافة HTTPS (مثل ``https://abuelkher3344-del.github.io/workconnect-platform/``)، وتأكد من وجود بصمة التطبيق في ``https://abuelkher3344-del.github.io/.well-known/assetlinks.json``.
3. **رفع التطبيق لمتجر Google Play:** ارفع ``android/workconnect-release.aab`` وأرفق الأيقونات من ``store-assets/``.
"@

[System.IO.File]::WriteAllText(
  (Join-Path $PackageDir "دليل_النشر_والتشغيل_النهائي.md"),
  $GuideText,
  [System.Text.UTF8Encoding]::new($false)
)

Write-Host "==> Final release package assembled at: $PackageDir" -ForegroundColor Green
Get-ChildItem $PackageDir | Select-Object Name, PSIsContainer
