# منصة وصلة عمل — WorkConnect Platform (المرحلة الثانية الكاملة)

منصة متكاملة متعددة الأجهزة (ويب، سطح مكتب، تابلت، وموبايل / PWA / Android AAB) لربط العمال بأصحاب العمل وعرض المشاريع للبيع، مدعومة بخادم خلفي حقيقي (`Node.js + Express + SQLite`)، وصلاحيات أدوار (`Worker` / `Employer` / `Admin`)، وإشعارات فورية عبر **Telegram Bot API**، ونظام اشتراكات ودفع متعدد الدول والعملات.

---

## 1. هيكلة المشروع

```text
D:\Projects\WorkConnectPlatform\
├── app/                         # تطبيق الواجهة (React 19 + TypeScript + Vite + Tailwind RTL)
├── server/                      # الخادم الخلفي (Express + node:sqlite + AES-256-GCM + JWT + Telegram Bot)
│   ├── data/                    # قاعدة بيانات SQLite المحلية (مستبعدة من Git)
│   ├── scripts/verify-api.ts    # اختبارات التكامل الشاملة للـ API والصلاحيات والدفع وتليجرام
│   └── src/
│       ├── config/env.ts        # قراءة متغيرات البيئة بأمان من server/.env
│       ├── db/                  # المخطط والتهيئة والبيانات الأولية
│       ├── security/            # تشفير الحقول الحساسة AES-256-GCM + scrypt + JWT
│       ├── middleware/          # التحقق من الجلسة وصلاحيات الأدوار (RBAC)
│       ├── services/            # خدمة Telegram Bot API، كتالوج الدول، دورة حياة الاشتراكات
│       └── routes/              # مسارات auth, opportunities, applications, projects, payments, admin
├── mobile/                      # إعدادات حزم الموبايل وتصدير AAB
├── config/                      # ملفات الإعداد الموحدة
├── assets/                      # الشعارات ومواد المتجر
├── signing/                     # مفاتيح التوقيع المحلية (مستبعدة من Git)
├── build/                       # مخرجات البناء النهائية للويب وAAB (مستبعدة من Git)
└── بيانات التطبيق الكاملة/      # التوثيق المرجعي للتطبيق
```

---

## 2. متغيرات البيئة المطلوبة (`.env`)

1. انسخ ملف `server/.env.example` إلى `server/.env` واضبط القيم التالية:

| المتغير | الوظيفة | مثال / ملاحظة |
|---|---|---|
| `PORT` | منفذ تشغيل الخادم الخلفي | `4000` |
| `DATABASE_PATH` | مسار قاعدة بيانات SQLite | `./data/workconnect.db` |
| `JWT_SECRET` | سر توقيع جلسات الدخول | نص عشوائي طويل (32+ خانة) |
| `DATA_ENCRYPTION_KEY` | مفتاح تشفير الهوية الوطنية والسكن (AES-256-GCM) | نص عشوائي قوي (32+ خانة) |
| `TELEGRAM_BOT_TOKEN` | توكن بوت تليجرام الإدارة من `@BotFather` | محمي في الخادم فقط |
| `TELEGRAM_ADMIN_CHAT_ID` | معرّف شات أو قناة الإدارة في تليجرام | رقم الشات أو القناة |
| `TELEGRAM_NOTIFY_ON_JOB` | إرسال تنبيه عند نشر وظيفة جديدة | `true` / `false` |
| `TELEGRAM_NOTIFY_ON_PROJECT` | إرسال تنبيه عند عرض مشروع للبيع | `true` / `false` |
| `TELEGRAM_NOTIFY_ON_SUBSCRIPTION` | إرسال تنبيه عند طلب تفعيل اشتراك | `true` / `false` |
| `ADMIN_PHONE` | رقم هاتف حساب الإدارة الافتراضي | `07700000000` |
| `ADMIN_PASSWORD` | كلمة مرور حساب الإدارة الافتراضي | غيّرها فوراً قبل النشر |
| `PAYMENT_WEBHOOK_SECRET` | سر التحقق HMAC لـ Webhook بوابات الدفع | نص سري طويل |

---

## 3. التشغيل والاختبار المحلي

```powershell
# 1. تشغيل الخادم الخلفي (على المنفذ 4000)
cd D:\Projects\WorkConnectPlatform\server
npm.cmd run dev

# 2. تشغيل الواجهة الأمامية (على المنفذ 5173 مع تمرير /api للخادم)
cd D:\Projects\WorkConnectPlatform\app
npm.cmd run dev
```

### حسابات الاختبار الجاهزة محلياً عند التهيئة الأولى
- **الإدارة (Admin):** هاتف `07700000000` — كلمة السر `Admin@12345`
- **صاحب عمل (Employer):** هاتف `07701111111` — كلمة السر `Employer123`
- **عامل (Worker):** هاتف `07702222222` — كلمة السر `Worker123`

### أوامر الفحص والاختبار
```powershell
cd D:\Projects\WorkConnectPlatform
npm.cmd run typecheck
npm.cmd run test:search
npm.cmd run test:api
```

---

## 4. البناء النهائي للويب وتصدير حزمة `AAB`
```powershell
# بناء الخادم الخلفي
cd D:\Projects\WorkConnectPlatform\server
npm.cmd run build

# بناء نسخة الويب النهائية إلى D:\Projects\WorkConnectPlatform\build\web
powershell -ExecutionPolicy Bypass -File D:\Projects\WorkConnectPlatform\mobile\scripts\build-web.ps1

# تصدير حزمة AAB و APK الموقّعة إلى D:\Projects\WorkConnectPlatform\build\releases\aab
powershell -ExecutionPolicy Bypass -File D:\Projects\WorkConnectPlatform\mobile\scripts\build-aab.ps1

# تجميع حزمة النشر النهائية الموحّدة في D:\Projects\WorkConnectPlatform\final-release-package
powershell -ExecutionPolicy Bypass -File D:\Projects\WorkConnectPlatform\mobile\scripts\assemble-release-package.ps1
```
