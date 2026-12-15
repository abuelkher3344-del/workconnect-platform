import React, { useMemo, useState } from 'react';
import { Building2, Eye, EyeOff, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { GOVERNORATES, SECTORS, SECTOR_LABELS } from '../../data/locations.seed';
import {
  getNextSerialNumber,
  sendAdminRegistrationNotification,
  type TelegramNotificationResult,
} from '../../services/telegramNotifier';
import {
  evaluatePasswordStrength,
  maskNationalId,
  normalizeDigits,
  sanitizeText,
  validateRegistration,
} from '../../services/validation';
import type { AccountType, RegisteredUserRecord, SectorId } from '../../types';
import { Badge } from '../ui/Badge';
import { TelegramPreviewCard } from './TelegramPreviewCard';

interface RegistrationSectionProps {
  registeredAccounts: RegisteredUserRecord[];
  onAccountRegistered: (record: RegisteredUserRecord) => void;
}

export function RegistrationSection({
  registeredAccounts,
  onAccountRegistered,
}: RegistrationSectionProps) {
  const [accountType, setAccountType] = useState<AccountType>('worker');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [governorate, setGovernorate] = useState('بغداد');
  const [residenceAddress, setResidenceAddress] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [sectorFocus, setSectorFocus] = useState<SectorId>('samoon_ovens');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [lastNotification, setLastNotification] = useState<TelegramNotificationResult | null>(null);
  const [lastSerial, setLastSerial] = useState<string | undefined>(undefined);

  const passwordStrength = useMemo(() => evaluatePasswordStrength(password), [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateRegistration({
      accountType,
      fullName,
      phone,
      governorate,
      residenceAddress,
      nationalId,
      sectorFocus,
      password,
      confirmPassword,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setSubmitting(true);
    setErrors({});

    const serialNumber = getNextSerialNumber();
    const sanitizedRecord: RegisteredUserRecord = {
      serialNumber,
      accountType,
      fullName: sanitizeText(fullName),
      phone: normalizeDigits(phone).replace(/[\s\-()]/g, ''),
      governorate,
      residenceAddress: sanitizeText(residenceAddress),
      nationalId: normalizeDigits(nationalId).replace(/\s+/g, ''),
      sectorFocus,
      createdAt: new Date().toISOString(),
    };

    const notifyResult = await sendAdminRegistrationNotification(sanitizedRecord);
    onAccountRegistered(sanitizedRecord);
    setLastNotification(notifyResult);
    setLastSerial(serialNumber);

    // Clear sensitive inputs immediately after submit
    setPassword('');
    setConfirmPassword('');
    setFullName('');
    setPhone('');
    setResidenceAddress('');
    setNationalId('');
    setSubmitting(false);
  };

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-subtle bg-surface p-5 shadow-card sm:p-6">
        <span className="inline-block rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
          إنشاء حساب وتوثيق البيانات
        </span>
        <h1 className="mt-2 text-xl font-bold tracking-tight text-ink-primary sm:text-2xl">
          تسجيل حساب جديد (عامل / صاحب عمل)
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
          اختر نوع حسابك وأدخل بياناتك الكاملة بدقة. يتم توليد رقم تسلسلي فوري وتجهيز إشعار منظم
          لتليجرام الإدارة دون تخزين أو إرسال كلمة السر.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Registration Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-subtle bg-surface p-5 shadow-card sm:p-6 lg:col-span-7"
          noValidate
        >
          {/* Account Type Segmented Selector */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-ink-secondary">
              نوع الحساب *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAccountType('worker')}
                className={`calm-transition flex items-center gap-3 rounded-xl border p-3.5 text-right ${
                  accountType === 'worker'
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-subtle bg-elevated/50 text-ink-secondary hover:border-strong'
                }`}
              >
                <UserCheck className="h-5 w-5 shrink-0" />
                <div>
                  <p className="text-sm font-bold">حساب عامل</p>
                  <p className="text-[11px] opacity-85">باحث عن فرصة عمل أو وردية</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setAccountType('employer')}
                className={`calm-transition flex items-center gap-3 rounded-xl border p-3.5 text-right ${
                  accountType === 'employer'
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-subtle bg-elevated/50 text-ink-secondary hover:border-strong'
                }`}
              >
                <Building2 className="h-5 w-5 shrink-0" />
                <div>
                  <p className="text-sm font-bold">حساب صاحب عمل</p>
                  <p className="text-[11px] opacity-85">توظيف عمال أو عرض مشاريع</p>
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="reg-fullname" className="mb-1 block text-xs font-semibold text-ink-secondary">
                الاسم الثلاثي الكامل *
              </label>
              <input
                id="reg-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثال: علي حسين محمد الجبوري"
                className="w-full rounded-xl border border-subtle bg-elevated/70 px-3.5 py-2.5 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
              />
              {errors.fullName && <p className="mt-1 text-xs text-rose-500">{errors.fullName}</p>}
            </div>

            <div>
              <label htmlFor="reg-phone" className="mb-1 block text-xs font-semibold text-ink-secondary">
                رقم الهاتف (واتساب / تليجرام) *
              </label>
              <input
                id="reg-phone"
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="07701234567"
                className="num-tabular w-full rounded-xl border border-subtle bg-elevated/70 px-3.5 py-2.5 text-left text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
              />
              {errors.phone && <p className="mt-1 text-xs text-rose-500">{errors.phone}</p>}
            </div>

            <div>
              <label htmlFor="reg-national-id" className="mb-1 block text-xs font-semibold text-ink-secondary">
                رقم البطاقة الوطنية / الهوية *
              </label>
              <input
                id="reg-national-id"
                type="text"
                dir="ltr"
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value)}
                placeholder="199512345678"
                className="num-tabular w-full rounded-xl border border-subtle bg-elevated/70 px-3.5 py-2.5 text-left text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
              />
              {errors.nationalId && (
                <p className="mt-1 text-xs text-rose-500">{errors.nationalId}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-gov" className="mb-1 block text-xs font-semibold text-ink-secondary">
                المحافظة / المدينة *
              </label>
              <select
                id="reg-gov"
                value={governorate}
                onChange={(e) => setGovernorate(e.target.value)}
                className="w-full rounded-xl border border-subtle bg-elevated/70 px-3.5 py-2.5 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
              >
                {GOVERNORATES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              {errors.governorate && (
                <p className="mt-1 text-xs text-rose-500">{errors.governorate}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-sector" className="mb-1 block text-xs font-semibold text-ink-secondary">
                {accountType === 'worker' ? 'القطاع والخبرة الأساسية *' : 'قطاع النشاط التجاري *'}
              </label>
              <select
                id="reg-sector"
                value={sectorFocus}
                onChange={(e) => setSectorFocus(e.target.value as SectorId)}
                className="w-full rounded-xl border border-subtle bg-elevated/70 px-3.5 py-2.5 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
              >
                {SECTORS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="reg-address" className="mb-1 block text-xs font-semibold text-ink-secondary">
                عنوان السكن بالتفصيل *
              </label>
              <input
                id="reg-address"
                type="text"
                value={residenceAddress}
                onChange={(e) => setResidenceAddress(e.target.value)}
                placeholder="مثال: الكرادة – قرب ساحة التحريات"
                className="w-full rounded-xl border border-subtle bg-elevated/70 px-3.5 py-2.5 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
              />
              {errors.residenceAddress && (
                <p className="mt-1 text-xs text-rose-500">{errors.residenceAddress}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-password" className="mb-1 block text-xs font-semibold text-ink-secondary">
                كلمة السر *
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="8 خانات (حروف + أرقام)"
                  className="w-full rounded-xl border border-subtle bg-elevated/70 py-2.5 pl-10 pr-3.5 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-primary"
                  aria-label={showPassword ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {/* Strength Indicator */}
              {password && (
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex flex-1 gap-1">
                    {[1, 2, 3].map((step) => (
                      <span
                        key={step}
                        className={`h-1.5 flex-1 rounded-full ${
                          passwordStrength.score >= step
                            ? passwordStrength.score === 3
                              ? 'bg-emerald-500'
                              : passwordStrength.score === 2
                                ? 'bg-accent'
                                : 'bg-amber-500'
                            : 'bg-elevated'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-ink-muted">{passwordStrength.label}</span>
                </div>
              )}
              {errors.password && <p className="mt-1 text-xs text-rose-500">{errors.password}</p>}
            </div>

            <div>
              <label htmlFor="reg-confirm" className="mb-1 block text-xs font-semibold text-ink-secondary">
                تأكيد كلمة السر *
              </label>
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="أعد كتابة كلمة السر"
                className="w-full rounded-xl border border-subtle bg-elevated/70 px-3.5 py-2.5 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-rose-500">{errors.confirmPassword}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-subtle pt-4">
            <p className="flex items-center gap-1.5 text-xs text-ink-muted">
              <ShieldCheck className="h-4 w-4 text-accent" />
              <span>بياناتك محمية ومشفرة ولا تُشارك كلمة السر أبداً</span>
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="calm-transition rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-accent-hover disabled:opacity-60"
            >
              {submitting ? 'جاري التسجيل...' : 'إنشاء الحساب وإرسال الإشعار'}
            </button>
          </div>
        </form>

        {/* Right Column: Telegram Admin Notification Preview & Recent Local Registrations */}
        <div className="space-y-5 lg:col-span-5">
          <TelegramPreviewCard result={lastNotification} serialNumber={lastSerial} />

          {registeredAccounts.length > 0 && (
            <div className="rounded-2xl border border-subtle bg-surface p-5 shadow-card">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-ink-primary">
                  <Users className="h-4 w-4 text-accent" />
                  <span>الحسابات المسجلة محلياً ({registeredAccounts.length})</span>
                </h3>
              </div>
              <div className="space-y-2.5">
                {registeredAccounts.slice(0, 4).map((acc) => (
                  <div
                    key={acc.serialNumber}
                    className="flex items-center justify-between gap-2 rounded-xl border border-subtle/80 bg-elevated/60 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink-primary">{acc.fullName}</p>
                      <p className="truncate text-[11px] text-ink-muted">
                        {acc.governorate} • {SECTOR_LABELS[acc.sectorFocus]} • هوية:{' '}
                        <span className="num-tabular">{maskNationalId(acc.nationalId)}</span>
                      </p>
                    </div>
                    <div className="shrink-0 text-left">
                      <Badge tone={acc.accountType === 'worker' ? 'success' : 'accent'}>
                        {acc.accountType === 'worker' ? 'عامل' : 'صاحب عمل'}
                      </Badge>
                      <p className="num-tabular mt-1 text-[10px] text-ink-muted">
                        {acc.serialNumber}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
