import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Globe,
  Landmark,
  Link2,
  ShieldCheck,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { COUNTRY_PAYMENT_PROFILES, SUBSCRIPTION_PLANS } from '../../data/payments.seed';
import { apiRequest } from '../../services/apiClient';
import { formatMoney } from '../../services/formatters';
import type {
  BoundPaymentMethod,
  CountryCode,
  PaymentMethod,
  SubscriptionInfo,
  SubscriptionPlan,
} from '../../types';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';

const COUNTRY_LIST: CountryCode[] = ['IQ', 'EG', 'SA', 'AE', 'JO', 'INTL'];

const SUB_STATUS_META: Record<
  string,
  { label: string; tone: 'success' | 'accent' | 'warm' | 'neutral'; desc: string }
> = {
  active: {
    label: 'نشط ومفعّل',
    tone: 'success',
    desc: 'اشتراكك ساري المفعول وتم التحقق منه من جهة الخادم.',
  },
  pending_review: {
    label: 'قيد المراجعة',
    tone: 'accent',
    desc: 'تم استلام طلب الاشتراك ومرجع الدفع وبانتظار الاعتماد الخادمي أو الإداري.',
  },
  grace_period: {
    label: 'فترة سماح',
    tone: 'warm',
    desc: 'انتهى موعد التجديد وأنت حالياً في فترة السماح (3 أيام) قبل التوقف.',
  },
  expired: {
    label: 'منتهي',
    tone: 'neutral',
    desc: 'انتهت صلاحية الاشتراك. قم بطلب تجديد جديد لاستعادة المزايا.',
  },
  rejected: {
    label: 'مرفوض',
    tone: 'warm',
    desc: 'لم يتم تأكيد عملية الدفع. راجع ملاحظة الإدارة أو أرسل مرجعاً صحيحاً.',
  },
};

export function PaymentsSection({ onGoToRegister }: { onGoToRegister?: () => void }) {
  const { user, subscription, setSubscription } = useAuth();
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>('IQ');

  const [boundMethods, setBoundMethods] = useState<BoundPaymentMethod[]>([]);
  const [linkProviderCode, setLinkProviderCode] = useState('superqi_iq');
  const [linkAccountRef, setLinkAccountRef] = useState('');
  const [linkError, setLinkError] = useState('');
  const [linking, setLinking] = useState(false);

  const [checkoutPlan, setCheckoutPlan] = useState<SubscriptionPlan | null>(null);
  const [selectedProviderCode, setSelectedProviderCode] = useState('');
  const [selectedBoundMethodId, setSelectedBoundMethodId] = useState('');
  const [paymentReference, setPaymentReference] = useState('');
  const [checkoutMsg, setCheckoutMsg] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [submittingSub, setSubmittingSub] = useState(false);

  const profile = COUNTRY_PAYMENT_PROFILES[selectedCountry];

  const loadSubscriptionAndMethods = useCallback(async () => {
    if (!user) {
      setBoundMethods([]);
      return;
    }
    try {
      const [methodsRes, subRes] = await Promise.all([
        apiRequest<{ methods: BoundPaymentMethod[] }>('/payments/methods'),
        apiRequest<{ current: SubscriptionInfo | null }>('/subscriptions/current'),
      ]);
      setBoundMethods(methodsRes.methods);
      setSubscription(subRes.current);
    } catch {
      // Ignore network errors
    }
  }, [user, setSubscription]);

  useEffect(() => {
    void loadSubscriptionAndMethods();
  }, [loadSubscriptionAndMethods]);

  useEffect(() => {
    const first = profile.methods[0]?.providerCode ?? '';
    setLinkProviderCode(first);
  }, [profile]);

  const openCheckout = (plan: SubscriptionPlan) => {
    if (!user) {
      onGoToRegister?.();
      return;
    }
    setCheckoutPlan(plan);
    setSelectedProviderCode(profile.methods[0]?.providerCode ?? '');
    const matchingBound = boundMethods.find((m) => m.countryCode === selectedCountry);
    setSelectedBoundMethodId(matchingBound?.id ?? '');
    setPaymentReference('');
    setCheckoutMsg('');
    setCheckoutError('');
  };

  const handleBindMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onGoToRegister?.();
      return;
    }
    setLinkError('');
    setLinking(true);
    try {
      await apiRequest('/payments/methods', {
        method: 'POST',
        body: {
          countryCode: selectedCountry,
          providerCode: linkProviderCode,
          accountReference: linkAccountRef,
        },
      });
      setLinkAccountRef('');
      await loadSubscriptionAndMethods();
    } catch (err) {
      setLinkError(err instanceof Error ? err.message : 'تعذر ربط وسيلة الدفع.');
    } finally {
      setLinking(false);
    }
  };

  const handleRemoveBoundMethod = async (id: string) => {
    await apiRequest(`/payments/methods/${id}`, { method: 'DELETE' });
    await loadSubscriptionAndMethods();
  };

  const handleRequestSubscription = async () => {
    if (!checkoutPlan) return;
    setCheckoutError('');
    setCheckoutMsg('');
    setSubmittingSub(true);
    try {
      const res = await apiRequest<{ subscription: SubscriptionInfo; message: string }>(
        '/subscriptions/request',
        {
          method: 'POST',
          body: {
            countryCode: selectedCountry,
            planId: checkoutPlan.id,
            providerCode: selectedProviderCode,
            paymentMethodId: selectedBoundMethodId || undefined,
            paymentReference,
          },
        }
      );
      setSubscription(res.subscription);
      setCheckoutMsg(res.message);
      setPaymentReference('');
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'تعذر إرسال طلب الاشتراك.');
    } finally {
      setSubmittingSub(false);
    }
  };

  const getCategoryIcon = (category: PaymentMethod['category']) => {
    switch (category) {
      case 'wallet':
        return <Wallet className="h-4 w-4 text-accent" />;
      case 'bank_transfer':
        return <Landmark className="h-4 w-4 text-accent" />;
      case 'card':
      default:
        return <CreditCard className="h-4 w-4 text-accent" />;
    }
  };

  const subMeta = subscription ? SUB_STATUS_META[subscription.status] : null;

  return (
    <section className="space-y-6">
      {/* Header + Country Switcher */}
      <div className="rounded-2xl border border-subtle bg-surface p-5 shadow-card sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <span className="inline-block rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
              الاشتراكات وبوابات الدفع المعتمدة من الخادم
            </span>
            <h1 className="mt-2 text-xl font-bold tracking-tight text-ink-primary sm:text-2xl">
              الباقات الشهرية وطرق الدفع حسب الدولة والعملة
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
              تُحسب الأسعار وتُوثق طلبات التفعيل والتجديد من جهة الخادم فقط، مع دعم محافظ العراق
              ومصر والخليج والدفع الدولي.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-subtle bg-elevated/70 px-3.5 py-2 text-xs">
            <Globe className="h-4 w-4 text-accent" />
            <span className="text-ink-muted">العملة:</span>
            <span className="font-bold text-ink-primary">{profile.currencyLabel}</span>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {COUNTRY_LIST.map((code) => {
            const item = COUNTRY_PAYMENT_PROFILES[code];
            const active = selectedCountry === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => setSelectedCountry(code)}
                className={`calm-transition rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                  active
                    ? 'border-accent bg-accent text-white'
                    : 'border-subtle bg-elevated/60 text-ink-secondary hover:border-strong hover:text-ink-primary'
                }`}
              >
                {item.countryName} ({item.currency})
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Server Subscription Status Banner */}
      {user && (
        <div className="rounded-2xl border border-subtle bg-surface p-5 shadow-card">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-ink-primary">حالة اشتراكك الحالي</h2>
                {subMeta ? (
                  <Badge tone={subMeta.tone}>{subMeta.label}</Badge>
                ) : (
                  <Badge tone="neutral">لا يوجد اشتراك نشط</Badge>
                )}
              </div>
              <p className="mt-1 text-xs text-ink-secondary">
                {subMeta
                  ? subMeta.desc
                  : 'اختر إحدى الباقات أدناه وأرسل مرجع الدفع لتفعيل الاشتراك بعد التحقق.'}
              </p>
              {subscription?.adminNote && (
                <p className="mt-1 text-xs font-medium text-accent">
                  ملاحظة الإدارة: {subscription.adminNote}
                </p>
              )}
            </div>

            {subscription && (
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-subtle bg-elevated/60 px-4 py-2.5 text-xs">
                <div>
                  <p className="text-[11px] text-ink-muted">الباقة والمبلغ</p>
                  <p className="num-tabular font-bold text-ink-primary">
                    {formatMoney(subscription.amount, subscription.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-ink-muted">التجديد القادم</p>
                  <p className="num-tabular flex items-center gap-1 font-semibold text-ink-primary">
                    <Clock className="h-3.5 w-3.5 text-accent" />
                    <span>
                      {subscription.renewsAt
                        ? new Date(subscription.renewsAt).toLocaleDateString('ar-IQ')
                        : 'بانتظار التفعيل'}
                    </span>
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Subscription Plans */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const price = profile.planPrices[plan.id] ?? 0;
          const highlighted = Boolean(plan.badgeText);
          return (
            <div
              key={plan.id}
              className={`flex flex-col justify-between rounded-2xl border bg-surface p-5 shadow-card ${
                highlighted ? 'border-accent ring-1 ring-accent/20' : 'border-subtle'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-ink-primary">{plan.title}</h3>
                  {plan.badgeText && <Badge tone="accent">{plan.badgeText}</Badge>}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                  {plan.subtitle}
                </p>

                <div className="mt-4 flex items-baseline gap-1.5 border-y border-subtle/80 py-3.5">
                  <span className="num-tabular text-2xl font-bold text-ink-primary">
                    {formatMoney(price, profile.currency)}
                  </span>
                  <span className="text-xs text-ink-muted">/ شهرياً</span>
                </div>

                <ul className="mt-4 space-y-2.5">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-xs text-ink-secondary">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => openCheckout(plan)}
                className={`calm-transition mt-6 w-full rounded-xl py-2.5 text-xs font-semibold ${
                  highlighted
                    ? 'bg-accent text-white hover:bg-accent-hover'
                    : 'border border-subtle bg-elevated text-ink-primary hover:border-strong'
                }`}
              >
                {user ? 'طلب تفعيل الباقة' : 'سجّل الدخول للاشتراك'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Bind Payment Method to User Account */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-subtle bg-surface p-5 shadow-card lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-ink-primary">
                وسائل الدفع المدعومة في {profile.countryName}
              </h2>
              <p className="text-xs text-ink-muted">
                جميع وسائل الدفع مربوطة بتحقق الخادم قبل تفعيل أي اشتراك
              </p>
            </div>
            <Badge tone="success">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>تحقق خادمي إلزامي</span>
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {profile.methods.map((method) => (
              <div
                key={method.id}
                className="rounded-xl border border-subtle bg-elevated/50 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft">
                    {getCategoryIcon(method.category)}
                  </div>
                  <span className="rounded-md bg-surface px-2 py-0.5 text-[10px] font-medium text-ink-muted">
                    {method.providerCode}
                  </span>
                </div>
                <h3 className="mt-2.5 text-sm font-bold text-ink-primary">{method.name}</h3>
                <p className="mt-1 text-[11px] text-ink-secondary">{method.settlementTime}</p>
                <p className="mt-0.5 text-[11px] text-ink-muted">{method.feesNote}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Link Payment Method Form */}
        <div className="rounded-2xl border border-subtle bg-surface p-5 shadow-card lg:col-span-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-ink-primary">
            <Link2 className="h-4 w-4 text-accent" />
            <span>ربط وسيلة دفع بحسابك</span>
          </h3>
          <p className="mt-1 text-xs text-ink-muted">
            تُحفظ آخر 4 خانات فقط بشكل مقنّع لتسهيل تجديد الاشتراك.
          </p>

          <form onSubmit={handleBindMethod} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                الوسيلة ({profile.countryName})
              </label>
              <select
                value={linkProviderCode}
                onChange={(e) => setLinkProviderCode(e.target.value)}
                className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-xs text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
              >
                {profile.methods.map((m) => (
                  <option key={m.providerCode} value={m.providerCode}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                رقم المحفظة / الحساب / آخر 4 أرقام
              </label>
              <input
                type="text"
                dir="ltr"
                value={linkAccountRef}
                onChange={(e) => setLinkAccountRef(e.target.value)}
                placeholder="07701234567"
                className="num-tabular w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-left text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
              />
            </div>

            {linkError && <p className="text-xs text-rose-500">{linkError}</p>}

            <button
              type="submit"
              disabled={linking}
              className="calm-transition w-full rounded-xl bg-accent py-2 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
            >
              {linking ? 'جاري الربط...' : user ? 'ربط الوسيلة بالحساب' : 'سجّل الدخول للربط'}
            </button>
          </form>

          {boundMethods.length > 0 && (
            <div className="mt-4 space-y-2 border-t border-subtle pt-3">
              <p className="text-xs font-semibold text-ink-secondary">وسائلك المربوطة:</p>
              {boundMethods.map((bm) => (
                <div
                  key={bm.id}
                  className="flex items-center justify-between rounded-xl border border-subtle bg-elevated/60 px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-ink-primary">{bm.methodLabel}</p>
                    <p className="num-tabular text-[11px] text-ink-muted">
                      {bm.accountReferenceMasked} ({bm.countryCode})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRemoveBoundMethod(bm.id)}
                    className="rounded-lg p-1 text-ink-muted hover:text-rose-500"
                    title="إزالة"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Subscription Request Modal (Always Pending Review until Server/Admin Verifies) */}
      <Modal
        open={Boolean(checkoutPlan)}
        onClose={() => setCheckoutPlan(null)}
        title={checkoutPlan ? `طلب تفعيل: ${checkoutPlan.title}` : ''}
        subtitle={`${profile.countryName} • المبلغ المعتمد: ${
          checkoutPlan
            ? formatMoney(profile.planPrices[checkoutPlan.id] ?? 0, profile.currency)
            : ''
        }`}
        maxWidthClass="max-w-lg"
      >
        {checkoutPlan && (
          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-xs font-semibold text-ink-secondary">
                اختر بوابة الدفع في {profile.countryName}
              </label>
              <div className="space-y-2">
                {profile.methods.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedProviderCode(m.providerCode)}
                    className={`calm-transition flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-right text-xs ${
                      selectedProviderCode === m.providerCode
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-subtle bg-elevated/60 text-ink-primary hover:border-strong'
                    }`}
                  >
                    <span className="font-semibold">{m.name}</span>
                    <span className="text-[11px] opacity-80">{m.settlementTime}</span>
                  </button>
                ))}
              </div>
            </div>

            {boundMethods.length > 0 && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                  الوسيلة المربوطة بحسابك (اختياري)
                </label>
                <select
                  value={selectedBoundMethodId}
                  onChange={(e) => setSelectedBoundMethodId(e.target.value)}
                  className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-xs text-ink-primary"
                >
                  <option value="">دفع مباشر بدون وسيلة محفوظة</option>
                  {boundMethods.map((bm) => (
                    <option key={bm.id} value={bm.id}>
                      {bm.methodLabel} — {bm.accountReferenceMasked}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                رقم الحوالة / المرجع / الإيصال للتحقق الخادمي *
              </label>
              <input
                type="text"
                dir="ltr"
                value={paymentReference}
                onChange={(e) => setPaymentReference(e.target.value)}
                placeholder="مثال: ZC-8849201 أو INSTA-44910"
                className="num-tabular w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-left text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-ink-muted">
                لأسباب أمنية، لا يُفعّل الاشتراك تلقائياً من الواجهة، بل يدخل بحالة "قيد المراجعة"
                حتى تأكيد الدفع من الخادم أو الإدارة.
              </p>
            </div>

            {checkoutError && <p className="text-xs text-rose-500">{checkoutError}</p>}

            {checkoutMsg && (
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                {checkoutMsg}
              </div>
            )}

            <div className="flex justify-end gap-2 border-t border-subtle pt-4">
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                className="rounded-xl border border-subtle bg-elevated px-4 py-2 text-xs font-semibold text-ink-secondary"
              >
                إغلاق
              </button>
              <button
                type="button"
                disabled={submittingSub}
                onClick={() => void handleRequestSubscription()}
                className="rounded-xl bg-accent px-5 py-2 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
              >
                {submittingSub ? 'جاري الإرسال...' : 'إرسال طلب التفعيل للمراجعة'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
