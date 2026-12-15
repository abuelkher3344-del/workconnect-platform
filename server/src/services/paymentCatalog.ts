export type CountryCode = 'IQ' | 'EG' | 'SA' | 'AE' | 'JO' | 'INTL';
export type CurrencyCode = 'IQD' | 'EGP' | 'SAR' | 'AED' | 'JOD' | 'USD';

export interface CatalogPaymentMethod {
  id: string;
  name: string;
  providerCode: string;
  category: 'wallet' | 'card' | 'bank_transfer';
  settlementTime: string;
  feesNote: string;
  supported: boolean;
}

export interface CatalogSubscriptionPlan {
  id: string;
  targetAccount: 'worker' | 'employer' | 'projects';
  title: string;
  subtitle: string;
  badgeText?: string;
  durationDays: number;
  features: string[];
}

export interface CatalogCountryProfile {
  countryCode: CountryCode;
  countryName: string;
  currency: CurrencyCode;
  currencyLabel: string;
  planPrices: Record<string, number>;
  methods: CatalogPaymentMethod[];
}

export const SUBSCRIPTION_PLANS: CatalogSubscriptionPlan[] = [
  {
    id: 'worker_plus',
    targetAccount: 'worker',
    title: 'باقة العامل الموثّق',
    subtitle: 'ظهور أولوية لدى أصحاب الأفران والمطاعم والشركات',
    durationDays: 30,
    features: [
      'إبراز الملف المهني وشارة التحقق السريع',
      'التقديم المباشر غير المحدود على الفرص اليومية',
      'إشعارات فورية عند توفر وظيفة في محافظتك أو بندك',
    ],
  },
  {
    id: 'employer_pro',
    targetAccount: 'employer',
    title: 'باقة صاحب العمل الاحترافية',
    subtitle: 'توظيف أسرع للورديات الفردية والمزدوجة وإدارة المتقدمين',
    badgeText: 'الأكثر طلباً',
    durationDays: 30,
    features: [
      'نشر حتى 15 إعلان وظيفة شهرياً مع تحديد الشفت والراتب',
      'استقبال ومراجعة طلبات العمال وإدارة القبول والرفض',
      'أولوية في نتائج البحث وتوثيق منشأتك',
    ],
  },
  {
    id: 'projects_enterprise',
    targetAccount: 'projects',
    title: 'باقة المشاريع والمنشآت',
    subtitle: 'لعرض المشاريع للبيع أو التوسع متعدد الفروع',
    durationDays: 30,
    features: [
      'نشر وإدارة المشاريع المعروضة للبيع في واجهة أصحاب العمل',
      'ترويج وتثبيت الإعلانات ذات القيمة العالية',
      'أولوية مراجعة ودعم تشغيلي من الإدارة',
    ],
  },
];

export const COUNTRY_PAYMENT_CATALOG: Record<CountryCode, CatalogCountryProfile> = {
  IQ: {
    countryCode: 'IQ',
    countryName: 'العراق',
    currency: 'IQD',
    currencyLabel: 'دينار عراقي (د.ع)',
    planPrices: {
      worker_plus: 10000,
      employer_pro: 35000,
      projects_enterprise: 75000,
    },
    methods: [
      {
        id: 'iq_superqi',
        name: 'سوبر كي (SuperQi)',
        providerCode: 'superqi_iq',
        category: 'wallet',
        settlementTime: 'فوري عبر تطبيق سوبر كي',
        feesNote: 'معتمد محلياً',
        supported: true,
      },
      {
        id: 'iq_zaincash',
        name: 'زين كاش (ZainCash)',
        providerCode: 'zaincash_iq',
        category: 'wallet',
        settlementTime: 'فوري خلال ثوانٍ',
        feesNote: 'بدون رسوم إضافية',
        supported: true,
      },
      {
        id: 'iq_asiahawala_rafidain',
        name: 'آسيا حوالة / ماستر الرافدين',
        providerCode: 'asiahawala_rafidain_iq',
        category: 'card',
        settlementTime: 'تحقق سريع عبر المرجع',
        feesNote: 'متاح لجميع المحافظات',
        supported: true,
      },
      {
        id: 'iq_cards_global',
        name: 'Visa / Mastercard الدولية',
        providerCode: 'stripe_intl',
        category: 'card',
        settlementTime: 'تفعيل عبر التحقق الخادمي',
        feesNote: 'دعم البطاقات العالمية',
        supported: true,
      },
    ],
  },
  EG: {
    countryCode: 'EG',
    countryName: 'مصر',
    currency: 'EGP',
    currencyLabel: 'جنيه مصري (ج.م)',
    planPrices: {
      worker_plus: 150,
      employer_pro: 490,
      projects_enterprise: 1200,
    },
    methods: [
      {
        id: 'eg_instapay',
        name: 'إنستا باي (InstaPay)',
        providerCode: 'instapay_eg',
        category: 'bank_transfer',
        settlementTime: 'فوري لحظي عبر عنوان الدفع',
        feesNote: 'تأكيد سريع للإيصال',
        supported: true,
      },
      {
        id: 'eg_vodafone_cash',
        name: 'فودافون كاش (Vodafone Cash)',
        providerCode: 'vodafone_cash_eg',
        category: 'wallet',
        settlementTime: 'فوري برقم المحفظة',
        feesNote: 'متاح 24/7',
        supported: true,
      },
      {
        id: 'eg_wallets_other',
        name: 'المحافظ الإلكترونية (اتصالات / أورنج / وي باي)',
        providerCode: 'paymob_wallets_eg',
        category: 'wallet',
        settlementTime: 'فوري',
        feesNote: 'دعم جميع المحافظ المصرية',
        supported: true,
      },
      {
        id: 'eg_meeza',
        name: 'بطاقة ميزة / Visa / Mastercard',
        providerCode: 'paymob_cards_eg',
        category: 'card',
        settlementTime: 'تأكيد آمن',
        feesNote: 'دعم 3D Secure',
        supported: true,
      },
    ],
  },
  SA: {
    countryCode: 'SA',
    countryName: 'السعودية',
    currency: 'SAR',
    currencyLabel: 'ريال سعودي (ر.س)',
    planPrices: {
      worker_plus: 29,
      employer_pro: 99,
      projects_enterprise: 249,
    },
    methods: [
      {
        id: 'sa_mada',
        name: 'بطاقة مدى (mada)',
        providerCode: 'moyasar_mada',
        category: 'card',
        settlementTime: 'فوري',
        feesNote: 'معتمد محلياً',
        supported: true,
      },
      {
        id: 'sa_apple_pay',
        name: 'Apple Pay',
        providerCode: 'moyasar_applepay',
        category: 'wallet',
        settlementTime: 'بلمسة واحدة',
        feesNote: 'مدعوم على أجهزة Apple',
        supported: true,
      },
      {
        id: 'sa_stcpay',
        name: 'STC Pay',
        providerCode: 'stcpay_sa',
        category: 'wallet',
        settlementTime: 'فوري برقم الجوال',
        feesNote: 'بدون رسوم',
        supported: true,
      },
      {
        id: 'sa_bank_fast',
        name: 'التحويل البنكي السريع (سريع / SARIE)',
        providerCode: 'sarie_bank_sa',
        category: 'bank_transfer',
        settlementTime: 'فوري بين البنوك السعودية',
        feesNote: 'مناسب للمنشآت والشركات',
        supported: true,
      },
    ],
  },
  AE: {
    countryCode: 'AE',
    countryName: 'الإمارات والخليج',
    currency: 'AED',
    currencyLabel: 'درهم إماراتي (د.إ)',
    planPrices: {
      worker_plus: 29,
      employer_pro: 99,
      projects_enterprise: 249,
    },
    methods: [
      {
        id: 'ae_apple_pay',
        name: 'Apple Pay / Google Pay',
        providerCode: 'paytabs_wallets',
        category: 'wallet',
        settlementTime: 'فوري',
        feesNote: 'تأكيد بيومتري',
        supported: true,
      },
      {
        id: 'ae_cards',
        name: 'Visa / Mastercard / مدى الخليجية',
        providerCode: 'paytabs_cards',
        category: 'card',
        settlementTime: 'فوري',
        feesNote: 'تجديد شهري مرن',
        supported: true,
      },
      {
        id: 'ae_bank',
        name: 'التحويل البنكي السريع (UAEFTS)',
        providerCode: 'bank_ae',
        category: 'bank_transfer',
        settlementTime: 'تحويل بنكي سريع',
        feesNote: 'مناسب لباقات الشركات',
        supported: true,
      },
    ],
  },
  JO: {
    countryCode: 'JO',
    countryName: 'الأردن',
    currency: 'JOD',
    currencyLabel: 'دينار أردني (د.أ)',
    planPrices: {
      worker_plus: 5,
      employer_pro: 18,
      projects_enterprise: 45,
    },
    methods: [
      {
        id: 'jo_cliq',
        name: 'كليك (CliQ)',
        providerCode: 'cliq_jo',
        category: 'bank_transfer',
        settlementTime: 'فوري بالاسم المستعار',
        feesNote: 'بدون عمولة',
        supported: true,
      },
      {
        id: 'jo_zaincash',
        name: 'زين كاش الأردن / دينارك',
        providerCode: 'zaincash_jo',
        category: 'wallet',
        settlementTime: 'فوري',
        feesNote: 'متاح 24/7',
        supported: true,
      },
      {
        id: 'jo_cards',
        name: 'Visa / Mastercard',
        providerCode: 'hyperpay_jo',
        category: 'card',
        settlementTime: 'فوري',
        feesNote: 'حماية 3DS',
        supported: true,
      },
    ],
  },
  INTL: {
    countryCode: 'INTL',
    countryName: 'دولي (USD)',
    currency: 'USD',
    currencyLabel: 'دولار أمريكي ($)',
    planPrices: {
      worker_plus: 8,
      employer_pro: 25,
      projects_enterprise: 65,
    },
    methods: [
      {
        id: 'intl_stripe_cards',
        name: 'البطاقات البنكية (Visa / Mastercard)',
        providerCode: 'stripe_global',
        category: 'card',
        settlementTime: 'فوري عالمياً',
        feesNote: 'دعم الفوترة الشهرية',
        supported: true,
      },
      {
        id: 'intl_wallets',
        name: 'بوابات الدفع الدولية (Apple Pay / Stripe)',
        providerCode: 'stripe_wallets',
        category: 'wallet',
        settlementTime: 'فوري',
        feesNote: 'متاح في الدول المدعومة',
        supported: true,
      },
    ],
  },
};
