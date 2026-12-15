import React, { useMemo, useState } from 'react';
import {
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  LogOut,
  Shield,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { GOVERNORATES, SECTORS, SECTOR_LABELS } from '../../data/locations.seed';
import { ApiError } from '../../services/apiClient';
import {
  evaluatePasswordStrength,
  normalizeDigits,
  sanitizeText,
  validateRegistration,
} from '../../services/validation';
import type { AccountType, SectorId, TelegramSendResult } from '../../types';
import { Badge } from '../ui/Badge';
import { TelegramPreviewCard } from './TelegramPreviewCard';

interface RegistrationSectionProps {
  onNavigateToSection?: (section: 'opportunities' | 'projects' | 'payments' | 'admin') => void;
}

const SUB_STATUS_AR: Record<string, { label: string; tone: 'success' | 'accent' | 'warm' | 'neutral' }> = {
  active: { label: 'نشط', tone: 'success' },
  pending_review: { label: 'قيد المراجعة', tone: 'accent' },
  grace_period: { label: 'فترة سماح', tone: 'warm' },
  expired: { label: 'منتهي', tone: 'neutral' },
  rejected: { label: 'مرفوض', tone: 'warm' },
};

export function RegistrationSection({ onNavigateToSection }: RegistrationSectionProps) {
  const { user, subscription, login, register, logout } = useAuth();
  const [authTab, setAuthTab] = useState<'login' | 'register'>('register');

  // Login state
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Register state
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
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Sensitive data reveal on own profile
  const [revealSensitive, setRevealSensitive] = useState(false);

  // Latest Telegram server result
  const [lastNotification, setLastNotification] = useState<TelegramSendResult | null>(null);
  const [lastSerialLabel, setLastSerialLabel] = useState<string | undefined>(undefined);
  const [lastTotalUsers, setLastTotalUsers] = useState<number | undefined>(undefined);

  const passwordStrength = useMemo(() => evaluatePasswordStrength(password), [password]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      await login(loginPhone, loginPassword);
      setLoginPassword('');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');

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

    try {
      const res = await register({
        role: accountType,
        fullName: sanitizeText(fullName),
        phone: normalizeDigits(phone).replace(/[\s\-()]/g, ''),
        governorate,
        residenceAddress: sanitizeText(residenceAddress),
        nationalId: normalizeDigits(nationalId).replace(/\s+/g, ''),
        sectorFocus,
        password,
      });

      setLastNotification(res.telegramNotification);
      setLastSerialLabel(res.user.serialLabel);
      setLastTotalUsers(res.totalUsers);

      setPassword('');
      setConfirmPassword('');
      setFullName('');
      setPhone('');
      setResidenceAddress('');
      setNationalId('');
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) {
        setErrors(err.fieldErrors);
      }
      setServerError(err instanceof Error ? err.message : 'تعذر إتمام التسجيل.');
    } finally {
      setSubmitting(false);
    }
  };

  // Authenticated Account Dashboard View
  if (user) {
    const roleLabel =
      user.role === 'admin'
        ? 'الإدارة (Admin)'
        : user.role === 'employer'
          ? 'صاحب عمل (Employer)'
          : 'عامل (Worker)';
    const subBadge = subscription ? SUB_STATUS_AR[subscription.status] : null;

    return (
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-subtle bg-surface p-5 shadow-card sm:flex-row sm:items-center sm:p-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="accent">{user.serialLabel}</Badge>
              <Badge tone="success">{roleLabel}</Badge>
            </div>
            <h1 className="mt-2 text-xl font-bold text-ink-primary sm:text-2xl">
              مرحباً، {user.fullName}
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              بياناتك الحساسة (الهوية الوطنية والسكن التفصيلي) مشفرة في قاعدة البيانات ولا تظهر
              للجمهور، ومتاحة لك وللإدارة فقط.
            </p>
          </div>

          <button
            type="button"
            onClick={logout}
            className="calm-transition inline-flex shrink-0 items-center gap-2 rounded-xl border border-subtle bg-elevated px-4 py-2.5 text-xs font-semibold text-ink-primary hover:border-rose-300 hover:text-rose-600"
          >
            <LogOut className="h-4 w-4" />
            <span>تسجيل الخروج</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Protected Personal Data Card */}
          <div className="space-y-4 rounded-2xl border border-subtle bg-surface p-5 shadow-card lg:col-span-7">
            <div className="flex items-center justify-between border-b border-subtle pb-3">
              <h2 className="text-sm font-bold text-ink-primary">الملف الشخصي المحمي</h2>
              <button
                type="button"
                onClick={() => setRevealSensitive((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-subtle bg-elevated px-2.5 py-1 text-xs font-medium text-ink-secondary hover:text-ink-primary"
              >
                {revealSensitive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{revealSensitive ? 'إخفاء الحساسة' : 'إظهار بياناتي'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-elevated/60 p-3">
                <p className="text-[11px] text-ink-muted">الرقم التسلسلي</p>
                <p className="num-tabular mt-0.5 text-sm font-bold text-ink-primary">
                  {user.serialLabel}
                </p>
              </div>
              <div className="rounded-xl bg-elevated/60 p-3">
                <p className="text-[11px] text-ink-muted">رقم الهاتف</p>
                <p className="num-tabular mt-0.5 text-sm font-bold text-ink-primary">{user.phone}</p>
              </div>
              <div className="rounded-xl bg-elevated/60 p-3">
                <p className="text-[11px] text-ink-muted">رقم الهوية الوطنية</p>
                <p className="num-tabular mt-0.5 text-sm font-bold text-ink-primary">
                  {revealSensitive ? user.nationalId : user.nationalIdMasked}
                </p>
              </div>
              <div className="rounded-xl bg-elevated/60 p-3">
                <p className="text-[11px] text-ink-muted">السكن / المنطقة</p>
                <p className="mt-0.5 text-sm font-medium text-ink-primary">
                  {user.governorate} — {revealSensitive ? user.residenceAddress : '•••• (مخفي)'}
                </p>
              </div>
              <div className="rounded-xl bg-elevated/60 p-3">
                <p className="text-[11px] text-ink-muted">القطاع الأساسي</p>
                <p className="mt-0.5 text-sm font-medium text-ink-primary">
                  {SECTOR_LABELS[user.sectorFocus] ?? user.sectorFocus}
                </p>
              </div>
              <div className="rounded-xl bg-elevated/60 p-3">
                <p className="text-[11px] text-ink-muted">حالة الاشتراك الشهري</p>
                <div className="mt-1 flex items-center gap-2">
                  {subBadge ? (
                    <Badge tone={subBadge.tone}>{subBadge.label}</Badge>
                  ) : (
                    <Badge tone="neutral">غير مشترك بعد</Badge>
                  )}
                </div>
              </div>
            </div>

            {onNavigateToSection && (
              <div className="flex flex-wrap gap-2 border-t border-subtle pt-4">
                <button
                  type="button"
                  onClick={() => onNavigateToSection('opportunities')}
                  className="rounded-xl bg-accent-soft px-3.5 py-2 text-xs font-semibold text-accent hover:bg-accent hover:text-white"
                >
                  تصفح الفرص والوظائف
                </button>
                {(user.role === 'employer' || user.role === 'admin') && (
                  <button
                    type="button"
                    onClick={() => onNavigateToSection('projects')}
                    className="rounded-xl bg-warm-soft px-3.5 py-2 text-xs font-semibold text-warm"
                  >
                    إدارة المشاريع للبيع
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigateToSection('payments')}
                  className="rounded-xl border border-subtle bg-elevated px-3.5 py-2 text-xs font-semibold text-ink-primary"
                >
                  إدارة الاشتراك وطرق الدفع
                </button>
                {user.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => onNavigateToSection('admin')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    <Shield className="h-3.5 w-3.5" />
                    <span>فتح لوحة الإدارة</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <TelegramPreviewCard
              result={lastNotification}
              serialLabel={lastSerialLabel}
              totalUsers={lastTotalUsers}
            />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-subtle bg-surface p-5 shadow-card sm:flex-row sm:items-center sm:p-6">
        <div>
          <span className="inline-block rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
            نظام الحسابات والصلاحيات الموحد
          </span>
          <h1 className="mt-2 text-xl font-bold tracking-tight text-ink-primary sm:text-2xl">
            تسجيل الدخول أو إنشاء حساب جديد
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
            يُمنع تكرار رقم الهاتف أو الهوية الوطنية، ويُمنح كل حساب رقماً تسلسلياً فريداً مع
            إرسال إشعار فوري منظم لتليجرام الإدارة.
          </p>
        </div>

        <div className="inline-flex shrink-0 rounded-xl border border-subtle bg-elevated p-1">
          <button
            type="button"
            onClick={() => setAuthTab('register')}
            className={`calm-transition inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
              authTab === 'register'
                ? 'bg-surface text-accent shadow-sm'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>حساب جديد</span>
          </button>
          <button
            type="button"
            onClick={() => setAuthTab('login')}
            className={`calm-transition inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
              authTab === 'login'
                ? 'bg-surface text-accent shadow-sm'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>تسجيل الدخول</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {authTab === 'login' ? (
            <form
              onSubmit={handleLogin}
              className="space-y-4 rounded-2xl border border-subtle bg-surface p-5 shadow-card sm:p-6"
            >
              <div className="flex items-center gap-2 border-b border-subtle pb-3">
                <KeyRound className="h-4 w-4 text-accent" />
                <h2 className="text-sm font-bold text-ink-primary">الدخول إلى حسابك الحالي</h2>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                  رقم الهاتف *
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={loginPhone}
                  onChange={(e) => setLoginPhone(e.target.value)}
                  placeholder="07701111111"
                  className="num-tabular w-full rounded-xl border border-subtle bg-elevated/70 px-3.5 py-2.5 text-left text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                  كلمة السر *
                </label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-subtle bg-elevated/70 px-3.5 py-2.5 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
                />
              </div>

              {loginError && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={loginLoading}
                className="calm-transition w-full rounded-xl bg-accent py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
              >
                {loginLoading ? 'جاري التحقق...' : 'دخول آمن'}
              </button>

              {/* Quick Demo Test Accounts Helper */}
              <div className="rounded-xl border border-subtle bg-elevated/60 p-3.5 text-[11px] text-ink-secondary">
                <p className="mb-1.5 font-bold text-ink-primary">حسابات الاختبار الجاهزة محلياً:</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setLoginPhone('07702222222');
                      setLoginPassword('Worker123');
                    }}
                    className="rounded-lg border border-subtle bg-surface px-2.5 py-1 hover:border-accent"
                  >
                    عامل (07702222222)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginPhone('07701111111');
                      setLoginPassword('Employer123');
                    }}
                    className="rounded-lg border border-subtle bg-surface px-2.5 py-1 hover:border-accent"
                  >
                    صاحب عمل (07701111111)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginPhone('07700000000');
                      setLoginPassword('Admin@12345');
                    }}
                    className="rounded-lg border border-subtle bg-surface px-2.5 py-1 hover:border-accent"
                  >
                    الإدارة (07700000000)
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <form
              onSubmit={handleRegister}
              className="space-y-5 rounded-2xl border border-subtle bg-surface p-5 shadow-card sm:p-6"
              noValidate
            >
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
                      <p className="text-[11px] opacity-85">تصفح الفرص والتقديم المباشر</p>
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
                      <p className="text-[11px] opacity-85">نشر وظائف وإدارة مشاريع للبيع</p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                    الاسم الثلاثي الكامل *
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="مثال: علي حسين محمد الجبوري"
                    className="w-full rounded-xl border border-subtle bg-elevated/70 px-3.5 py-2.5 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
                  />
                  {errors.fullName && <p className="mt-1 text-xs text-rose-500">{errors.fullName}</p>}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                    رقم الهاتف *
                  </label>
                  <input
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
                  <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                    رقم البطاقة الوطنية / الهوية *
                  </label>
                  <input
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
                  <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                    المحافظة / المدينة *
                  </label>
                  <select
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
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                    القطاع الأساسي *
                  </label>
                  <select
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
                  <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                    السكن / المنطقة بالتفصيل *
                  </label>
                  <input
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
                  <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                    كلمة السر *
                  </label>
                  <div className="relative">
                    <input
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
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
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
                  <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                    تأكيد كلمة السر *
                  </label>
                  <input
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

              {serverError && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200">
                  {serverError}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-subtle pt-4">
                <p className="flex items-center gap-1.5 text-xs text-ink-muted">
                  <ShieldCheck className="h-4 w-4 text-accent" />
                  <span>تُشفّر الهوية الوطنية والسكن ولا تُرسل كلمة السر لتليجرام</span>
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
          )}
        </div>

        <div className="lg:col-span-5">
          <TelegramPreviewCard
            result={lastNotification}
            serialLabel={lastSerialLabel}
            totalUsers={lastTotalUsers}
          />
        </div>
      </div>
    </section>
  );
}
