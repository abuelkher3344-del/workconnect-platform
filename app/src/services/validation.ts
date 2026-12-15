import type { UserRegistrationInput } from '../types';

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

const ARABIC_INDIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function normalizeDigits(value: string): string {
  return value.replace(/[٠-٩]/g, (d) => {
    const idx = ARABIC_INDIC_DIGITS.indexOf(d);
    return idx >= 0 ? String(idx) : d;
  });
}

export function sanitizeText(value: string): string {
  return value.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
}

export function maskNationalId(nationalId: string): string {
  const clean = normalizeDigits(nationalId).trim();
  if (clean.length <= 5) return '***';
  return `${clean.slice(0, 3)}${'•'.repeat(Math.max(3, clean.length - 6))}${clean.slice(-3)}`;
}

export function evaluatePasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3;
  label: string;
} {
  if (!password) return { score: 0, label: 'أدخل كلمة سر' };
  const hasMinLen = password.length >= 8;
  const hasLetter = /[A-Za-z\u0600-\u06FF]/.test(password);
  const hasNumber = /\d/.test(normalizeDigits(password));
  const hasSymbolOrUpper = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]|[A-Z]/.test(password);

  if (hasMinLen && hasLetter && hasNumber && hasSymbolOrUpper) {
    return { score: 3, label: 'قوية' };
  }
  if (hasMinLen && hasLetter && hasNumber) {
    return { score: 2, label: 'متوسطة ومقبولة' };
  }
  return { score: 1, label: 'ضعيفة (8 أحرف مع أرقام)' };
}

export function validateRegistration(input: UserRegistrationInput): ValidationResult {
  const errors: Record<string, string> = {};

  const fullName = sanitizeText(input.fullName);
  const nameWords = fullName.split(' ').filter((w) => w.length >= 2);
  if (nameWords.length < 3) {
    errors.fullName = 'يرجى كتابة الاسم الثلاثي كاملاً (ثلاثة مقاطع على الأقل).';
  }

  const normalizedPhone = normalizeDigits(input.phone).replace(/[\s\-()]/g, '');
  const phoneDigitsOnly = normalizedPhone.replace(/^\+/, '');
  if (!/^\d{9,15}$/.test(phoneDigitsOnly)) {
    errors.phone = 'يرجى إدخال رقم هاتف صحيح (من 9 إلى 15 رقماً).';
  }

  if (!sanitizeText(input.governorate)) {
    errors.governorate = 'يرجى اختيار المحافظة أو المدينة.';
  }

  const residenceAddress = sanitizeText(input.residenceAddress);
  if (residenceAddress.length < 5) {
    errors.residenceAddress = 'يرجى كتابة عنوان السكن بوضوح (الحي / المنطقة).';
  }

  const normalizedNationalId = normalizeDigits(input.nationalId).replace(/\s+/g, '');
  if (!/^[A-Za-z0-9]{8,16}$/.test(normalizedNationalId)) {
    errors.nationalId = 'رقم البطاقة الوطنية / الهوية يجب أن يتكون من 8 إلى 16 رقماً أو حرفاً.';
  }

  const password = input.password;
  const hasLetter = /[A-Za-z\u0600-\u06FF]/.test(password);
  const hasNumber = /\d/.test(normalizeDigits(password));
  if (password.length < 8 || !hasLetter || !hasNumber) {
    errors.password = 'كلمة السر يجب أن لا تقل عن 8 خانات وتحتوي على حروف وأرقام.';
  }

  if (input.confirmPassword !== input.password) {
    errors.confirmPassword = 'كلمتا السر غير متطابقتين.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface OpportunityFormInput {
  title: string;
  roleBand: string;
  governorate: string;
  district: string;
  employerOrWorkerName: string;
  shiftHours: string;
  salaryMin: number;
  salaryMax: number;
  summary: string;
}

export function validateOpportunityForm(input: OpportunityFormInput): ValidationResult {
  const errors: Record<string, string> = {};
  if (sanitizeText(input.title).length < 6) errors.title = 'عنوان الفرصة قصير جداً.';
  if (sanitizeText(input.roleBand).length < 3) errors.roleBand = 'يرجى تحديد البند أو التخصص الوظيفي.';
  if (!sanitizeText(input.governorate)) errors.governorate = 'اختر المحافظة.';
  if (sanitizeText(input.district).length < 2) errors.district = 'حدد المنطقة أو الحي.';
  if (sanitizeText(input.employerOrWorkerName).length < 3) {
    errors.employerOrWorkerName = 'أدخل اسم المنشأة أو صاحب الطلب.';
  }
  if (sanitizeText(input.shiftHours).length < 3) errors.shiftHours = 'أدخل تفاصيل ساعات العمل.';
  if (input.salaryMin <= 0) errors.salaryMin = 'أدخل الراتب المتوقع.';
  if (input.salaryMax > 0 && input.salaryMax < input.salaryMin) {
    errors.salaryMax = 'الحد الأعلى للراتب يجب أن يكون أكبر من أو يساوي الحد الأدنى.';
  }
  if (sanitizeText(input.summary).length < 12) errors.summary = 'أضف وصفاً مختصراً لا يقل عن 12 حرفاً.';

  return { valid: Object.keys(errors).length === 0, errors };
}

export interface ProjectFormInput {
  title: string;
  governorate: string;
  district: string;
  ownerName: string;
  askingPrice: number;
  monthlyRevenueEstimate: string;
  summary: string;
}

export function validateProjectForm(input: ProjectFormInput): ValidationResult {
  const errors: Record<string, string> = {};
  if (sanitizeText(input.title).length < 6) errors.title = 'عنوان المشروع قصير جداً.';
  if (!sanitizeText(input.governorate)) errors.governorate = 'اختر المحافظة.';
  if (sanitizeText(input.district).length < 2) errors.district = 'حدد الموقع التفصيلي.';
  if (sanitizeText(input.ownerName).length < 3) errors.ownerName = 'أدخل اسم المالك أو المؤسسة.';
  if (input.askingPrice <= 0) errors.askingPrice = 'أدخل السعر المطلوب للمشروع.';
  if (sanitizeText(input.monthlyRevenueEstimate).length < 3) {
    errors.monthlyRevenueEstimate = 'أدخل تقدير الدخل الشهري.';
  }
  if (sanitizeText(input.summary).length < 12) errors.summary = 'أضف نبذة واضحة عن المشروع.';

  return { valid: Object.keys(errors).length === 0, errors };
}
