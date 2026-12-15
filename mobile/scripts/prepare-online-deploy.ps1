$ErrorActionPreference = "Stop"

$RootDir = (Resolve-Path "$PSScriptRoot\..\..").Path
$DeployDir = Join-Path $RootDir "online-deploy-ready"
$WebBuildDir = Join-Path $RootDir "build\web"
$ServerDir = Join-Path $RootDir "server"
$ServerDistDir = Join-Path $ServerDir "dist"
$AssetLinksSrc = Join-Path $RootDir "app\public\.well-known\assetlinks.json"
$NoJekyllSrc = Join-Path $RootDir "app\public\.nojekyll"

foreach ($reqPath in @($WebBuildDir, $ServerDistDir, $AssetLinksSrc)) {
  if (-not (Test-Path $reqPath)) {
    throw "Missing required build output: $reqPath. Run server:build and build-web.ps1 first."
  }
}

# Ensure .nojekyll is present in build\web as well
if (Test-Path $NoJekyllSrc) {
  Copy-Item -Path $NoJekyllSrc -Destination (Join-Path $WebBuildDir ".nojekyll") -Force
}

Write-Host "==> Preparing online-deploy-ready package at $DeployDir..." -ForegroundColor Cyan
if (Test-Path $DeployDir) {
  Remove-Item -Path $DeployDir -Recurse -Force
}

$DeployWeb = Join-Path $DeployDir "web"
$DeployServer = Join-Path $DeployDir "server"
$DeployServerDist = Join-Path $DeployServer "dist"
$DeployWellKnown = Join-Path $DeployDir "well-known"
$DeployEnvTemplates = Join-Path $DeployDir "env-templates"

foreach ($d in @($DeployWeb, $DeployServer, $DeployServerDist, $DeployWellKnown, $DeployEnvTemplates)) {
  New-Item -ItemType Directory -Path $d -Force | Out-Null
}

# 1. Static Production Web / PWA Files
Copy-Item -Path "$WebBuildDir\*" -Destination $DeployWeb -Recurse -Force
if (Test-Path $NoJekyllSrc) {
  Copy-Item -Path $NoJekyllSrc -Destination (Join-Path $DeployWeb ".nojekyll") -Force
}

# 2. Production Server Runtime Files (NO server/.env or local SQLite DB!)
Copy-Item -Path "$ServerDistDir\*" -Destination $DeployServerDist -Recurse -Force
Copy-Item -Path (Join-Path $ServerDir "package.json") -Destination $DeployServer -Force
Copy-Item -Path (Join-Path $ServerDir "package-lock.json") -Destination $DeployServer -Force

[System.IO.File]::WriteAllText(
  (Join-Path $DeployServer "Procfile"),
  "web: node dist/index.js`n",
  [System.Text.UTF8Encoding]::new($false)
)

# 3. Root Digital Asset Links file
Copy-Item -Path $AssetLinksSrc -Destination (Join-Path $DeployWellKnown "assetlinks.json") -Force

# 4. Production Environment Templates
$FrontendProdTemplate = @"
# Frontend Production Env (ضعه في .env قبل تنفيذ build-web.ps1 إذا تغيّر رابط الخادم)
VITE_APP_NAME=وصلة عمل — WorkConnect
VITE_API_BASE_URL=https://api.yourdomain.com/api
VITE_DEFAULT_COUNTRY=IQ
VITE_PAYMENT_MODE=server_verified
"@

$ServerProdTemplate = @"
# Server Production Env (ضعه على استضافة الخادم كمتغيرات بيئة حية أو server/.env)
PORT=4000
NODE_ENV=production
CORS_ORIGIN=https://abuelkher3344-del.github.io

DATABASE_PATH=./data/workconnect.db

JWT_SECRET=REPLACE_WITH_YOUR_64_HEX_JWT_SECRET
DATA_ENCRYPTION_KEY=REPLACE_WITH_YOUR_64_HEX_AES_KEY

TELEGRAM_BOT_TOKEN=
TELEGRAM_ADMIN_CHAT_ID=
TELEGRAM_NOTIFY_ON_JOB=true
TELEGRAM_NOTIFY_ON_PROJECT=true
TELEGRAM_NOTIFY_ON_SUBSCRIPTION=true

ADMIN_FULL_NAME=مدير منصة وصلة عمل
ADMIN_PHONE=07700000000
ADMIN_PASSWORD=REPLACE_WITH_STRONG_ADMIN_PASSWORD

PAYMENT_WEBHOOK_SECRET=REPLACE_WITH_YOUR_48_HEX_WEBHOOK_SECRET
"@

[System.IO.File]::WriteAllText(
  (Join-Path $DeployEnvTemplates "frontend.env.production.example"),
  $FrontendProdTemplate,
  [System.Text.UTF8Encoding]::new($false)
)
[System.IO.File]::WriteAllText(
  (Join-Path $DeployEnvTemplates "server.env.production.example"),
  $ServerProdTemplate,
  [System.Text.UTF8Encoding]::new($false)
)
[System.IO.File]::WriteAllText(
  (Join-Path $DeployServer ".env.production.example"),
  $ServerProdTemplate,
  [System.Text.UTF8Encoding]::new($false)
)

# 5. Step-by-step Arabic Go-Live Guide
$HowToGoLive = @'
# دليل النشر الأونلاين النهائي — منصة وصلة عمل (WorkConnect)

هذا المجلد (`online-deploy-ready`) يحتوي على كل الملفات النظيفة الجاهزة للرفع الأونلاين دون أي مفاتيح أو أسرار خاصة.

---

## 1. النطاق والرابط المهيأ حالياً
- **رابط الواجهة المهيأ في إعدادات التطبيق (`twa-manifest.template.json`):**
  `https://abuelkher3344-del.github.io/workconnect-platform/`
- **بصمة التوقيع المربوطة في `well-known/assetlinks.json`:**
  `A5:FC:06:FD:5A:B5:3F:D2:E9:47:3F:1C:14:9A:1D:F1:13:7E:32:2D:68:9F:C9:02:AB:05:9A:3E:D7:99:7C:8E`

---

## 2. خطوات الرفع الأونلاين خطوة بخطوة

### أولاً: تشغيل الخادم الخلفي على استضافة Node 22 تدعم `HTTPS`
1. ارفع محتويات مجلد `online-deploy-ready/server/` إلى استضافة Node (مثل Render أو Railway أو Fly.io أو VPS مع Nginx/SSL).
2. عيّن متغيرات البيئة في لوحة الاستضافة استناداً إلى `env-templates/server.env.production.example`:
   - `NODE_ENV=production`
   - `CORS_ORIGIN=https://abuelkher3344-del.github.io` (أو رابط الواجهة الفعلي إذا تغيّر)
   - `JWT_SECRET` و `DATA_ENCRYPTION_KEY` و `PAYMENT_WEBHOOK_SECRET` (منسوخة من `D:\Projects\WorkConnectPlatform\server\.env`)
   - `ADMIN_PHONE` و `ADMIN_PASSWORD`
   - `TELEGRAM_BOT_TOKEN` و `TELEGRAM_ADMIN_CHAT_ID` (من `@BotFather` وحسابك في تليجرام)
3. أمر التثبيت والتشغيل على الاستضافة:
   ```bash
   npm ci --omit=dev
   node dist/index.js
   ```
4. تأكد من فتح رابط الفحص في المتصفح:
   `https://<your-api-domain>/api/health` -> يجب أن يعود `{"ok": true, ...}`.

### ثانياً: تحديث رابط الـ `API` وإعادة بناء الواجهة (عند تغيّر النطاق)
- إذا رفعت الخادم على رابط جديد مثل `https://api.example.com`:
  1. عدّل `VITE_API_BASE_URL=https://api.example.com/api` في `D:\Projects\WorkConnectPlatform\.env`.
  2. إذا تغيّر رابط الواجهة عن `https://abuelkher3344-del.github.io/workconnect-platform/`، حدّث `host` و`startUrl` و`iconUrl` و`maskableIconUrl` و`webManifestUrl` و`fullScopeUrl` في `D:\Projects\WorkConnectPlatform\mobile\twa\twa-manifest.template.json` وحدّث `CORS_ORIGIN` في الخادم.
  3. أعد تشغيل `mobile\scripts\build-web.ps1` ثم `mobile\scripts\prepare-online-deploy.ps1` (و`build-aab.ps1` إذا تغيّر نطاق الواجهة).

### ثالثاً: رفع الواجهة على استضافة `HTTPS`
- **على GitHub Pages (`abuelkher3344-del.github.io`):**
  1. ارفع محتويات `online-deploy-ready/web/` إلى مستودع النشر (مثل `workconnect-platform` ليصبح الرابط `https://abuelkher3344-del.github.io/workconnect-platform/`).
  2. ادمج محتوى `online-deploy-ready/well-known/assetlinks.json` داخل `https://abuelkher3344-del.github.io/.well-known/assetlinks.json` دون حذف بصمات تطبيقاتك السابقة.
- **أو على Cloudflare Pages / Netlify:**
  - اسحب مجلد `online-deploy-ready/web/` مباشرة للرفع الفوري مع شهادة SSL تلقائية.

---

## 3. التحقق النهائي في متصفح جوجل كروم (Google Chrome)
1. افتح الرابط النهائي (`https://abuelkher3344-del.github.io/workconnect-platform/` أو رابطك المخصص) في **Google Chrome**.
2. اضغط `F12` -> تبويب **Network** وتأكد أن طلبات `/api/opportunities` و`/api/projects` تعود برمز `200 OK` دون أخطاء CORS.
3. جرّب التبديل بين **الوضع الداكن والفاتح**، والبحث الفوري بكلمة مثل `خباز` أو `شلاع` أو `WC-JOB-1001`.
4. أنشئ حساباً تجريبياً جديداً وتأكد من ظهور `المستخدم #N` واستلام إشعار تليجرام الإدارة.
5. افتح `https://<your-domain>/.well-known/assetlinks.json` وتأكد أنه يعود `200 OK` بصيغة JSON.
'@

[System.IO.File]::WriteAllText(
  (Join-Path $DeployDir "HOW_TO_GO_LIVE.md"),
  $HowToGoLive,
  [System.Text.UTF8Encoding]::new($false)
)

Write-Host "==> Online deployment package ready at: $DeployDir" -ForegroundColor Green
Get-ChildItem $DeployDir | Select-Object Name, PSIsContainer
