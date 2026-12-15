# منصة وصلة عمل — WorkConnect Platform

منصة احترافية متعددة المنصات (ويب، سطح مكتب، تابلت، وموبايل / PWA / Android TWA) لربط العمال بأصحاب العمل في قطاعات المخابز، أفران الصمون، المطاعم، الفنادق، الشركات، المقاهي والخدمات، مع قسم خاص لعرض المشاريع للبيع، وبحث فوري متقدم، وإدارة اشتراكات وطرق دفع حسب الدولة، وتهيئة إشعارات تليجرام للإدارة.

---

## 1. هيكلة المشروع

```text
D:\Projects\WorkConnectPlatform\
├── app/                         # تطبيق الواجهة (React 19 + TypeScript + Vite + Tailwind RTL)
│   ├── public/                  # ملفات PWA (manifest.webmanifest, sw.js, icons)
│   └── src/
│       ├── components/          # مكونات الواجهة مقسّمة حسب النطاق
│       ├── context/             # إدارة الوضع الداكن والفاتح (ThemeContext)
│       ├── data/                # البيانات الأولية والمناطق والقطاعات وبوابات الدفع
│       ├── services/            # محرك البحث العربي، التحقق، إشعار تليجرام، سجل بوابات الدفع
│       └── types/               # عقود TypeScript الصارمة
├── mobile/                      # إعدادات حزم الموبايل وتصدير AAB
│   ├── twa/                     # قالب twa-manifest.template.json لـ Bubblewrap
│   ├── capacitor/               # إعداد Capacitor اختياري
│   └── scripts/                 # سكربتات PowerShell للبناء وتصدير AAB
├── config/                      # ملفات الإعداد الموحدة (القطاعات، الدفع، المنصة)
├── assets/                      # الشعارات والأيقونات ومواد المتجر
├── signing/                     # مجلد مفاتيح التوقيع المحلية (signing/keys مستبعد من Git)
├── build/                       # مخرجات البناء النهائية للويب وحزم AAB (مستبعد من Git)
└── بيانات التطبيق الكاملة/      # التوثيق المرجعي للتطبيق وبيانات التحديثات المستقبلية
```

---

## 2. التشغيل والتطوير المحلي

### المتطلبات
- Node.js v22 LTS (`C:\Users\CSS\AppData\Local\Programs\dev-tools\node`)
- Git (`C:\Users\CSS\AppData\Local\Programs\dev-tools\mingit\cmd`)
- لإصدار حزم أندرويد `AAB`: JDK 17 + Android SDK + Bubblewrap CLI

### أوامر التشغيل
```powershell
# تثبيت الحزم
cd D:\Projects\WorkConnectPlatform\app
npm.cmd install

# تشغيل خادم التطوير المحلي
npm.cmd run dev

# فحص الأنواع (TypeScript)
npm.cmd run typecheck

# اختبار محرك البحث والتحقق وإشعار تليجرام
cd D:\Projects\WorkConnectPlatform
npm.cmd run test:search
```

---

## 3. البناء النهائي للويب وتصدير حزمة التطبيق (`AAB`)

### بناء نسخة الويب النهائية إلى `build/web/`
```powershell
powershell -ExecutionPolicy Bypass -File D:\Projects\WorkConnectPlatform\mobile\scripts\build-web.ps1
```

### تصدير حزمة Google Play (`AAB`) إلى `build/releases/aab/`
1. أنشئ أو ضع ملف التوقيع `android.keystore` داخل `D:\Projects\WorkConnectPlatform\signing\keys\` وحدث بيانات التوقيع محلياً.
2. انشر نسخة الويب على نطاق HTTPS عام (مثل GitHub Pages) وحدث `host` في `mobile/twa/twa-manifest.template.json`.
3. نفّذ سكربت تصدير الحزمة:
```powershell
powershell -ExecutionPolicy Bypass -File D:\Projects\WorkConnectPlatform\mobile\scripts\build-aab.ps1
```

---

## 4. الأمان والخصوصية
- لا يتم حفظ كلمة السر في `localStorage` ولا تُرسل أبداً إلى تليجرام.
- عند تفعيل ربط تليجرام في الإنتاج، استخدم `VITE_TELEGRAM_WEBHOOK_URL` كوسيط خادمي آمن (Cloudflare Worker / Backend Endpoint) بدلاً من وضع رمز البوت (`Bot Token`) في كود الواجهة.
- المجلدات `signing/keys/` و`build/` و`.env` و`الكلمات السرية ومفاتيح التحديثات المستقبلية/` مستبعدة تماماً في `.gitignore`.
