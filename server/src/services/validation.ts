const ARABIC_INDIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function normalizeDigits(value: string): string {
  return value.replace(/[٠-٩]/g, (d) => {
    const idx = ARABIC_INDIC_DIGITS.indexOf(d);
    return idx >= 0 ? String(idx) : d;
  });
}

export function sanitizeText(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
}

export function normalizePhone(rawPhone: unknown): string {
  if (typeof rawPhone !== 'string') return '';
  return normalizeDigits(rawPhone).replace(/[\s\-()]/g, '').trim();
}

export function normalizeNationalId(rawId: unknown): string {
  if (typeof rawId !== 'string') return '';
  return normalizeDigits(rawId).replace(/\s+/g, '').trim();
}

export const ALLOWED_SECTORS = new Set([
  'bakeries',
  'samoon_ovens',
  'restaurants',
  'hotels',
  'companies',
  'cafes',
  'services',
]);

export const ALLOWED_SHIFTS = new Set(['single_shift', 'double_shift', 'flexible']);

export const ALLOWED_CURRENCIES = new Set(['IQD', 'SAR', 'AED', 'JOD', 'EGP', 'USD']);

export function validateRegisterBody(body: Record<string, unknown>): {
  valid: boolean;
  errors: Record<string, string>;
  cleaned: {
    role: 'worker' | 'employer';
    fullName: string;
    phone: string;
    governorate: string;
    residenceAddress: string;
    nationalId: string;
    sectorFocus: string;
    password: string;
  };
} {
  const errors: Record<string, string> = {};

  const roleRaw = body.role ?? body.accountType;
  const role: 'worker' | 'employer' = roleRaw === 'employer' ? 'employer' : 'worker';
  if (roleRaw !== 'worker' && roleRaw !== 'employer') {
    errors.role = 'نوع الحساب يجب أن يكون عامل أو صاحب عمل فقط.';
  }

  const fullName = sanitizeText(body.fullName);
  const words = fullName.split(' ').filter((w) => w.length >= 2);
  if (words.length < 3) {
    errors.fullName = 'يرجى إدخال الاسم الثلاثي كاملاً.';
  }

  const phone = normalizePhone(body.phone);
  const phoneDigitsOnly = phone.replace(/^\+/, '');
  if (!/^\d{9,15}$/.test(phoneDigitsOnly)) {
    errors.phone = 'رقم الهاتف غير صالح (يجب أن يتكون من 9 إلى 15 رقماً).';
  }

  const governorate = sanitizeText(body.governorate);
  if (!governorate) {
    errors.governorate = 'يرجى تحديد المحافظة أو المدينة.';
  }

  const residenceAddress = sanitizeText(body.residenceAddress);
  if (residenceAddress.length < 5) {
    errors.residenceAddress = 'يرجى إدخال عنوان السكن / المنطقة بوضوح.';
  }

  const nationalId = normalizeNationalId(body.nationalId);
  if (!/^[A-Za-z0-9]{8,16}$/.test(nationalId)) {
    errors.nationalId = 'رقم البطاقة الوطنية / الهوية يجب أن يتكون من 8 إلى 16 خانة.';
  }

  const sectorRaw = sanitizeText(body.sectorFocus);
  const sectorFocus = ALLOWED_SECTORS.has(sectorRaw) ? sectorRaw : 'bakeries';

  const password = typeof body.password === 'string' ? body.password : '';
  const hasLetter = /[A-Za-z\u0600-\u06FF]/.test(password);
  const hasNumber = /\d/.test(normalizeDigits(password));
  if (password.length < 8 || !hasLetter || !hasNumber) {
    errors.password = 'كلمة السر يجب أن تكون 8 خانات على الأقل وتحتوي حروفاً وأرقاماً.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    cleaned: {
      role,
      fullName,
      phone,
      governorate,
      residenceAddress,
      nationalId,
      sectorFocus,
      password,
    },
  };
}
