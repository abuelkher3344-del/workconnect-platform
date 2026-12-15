import { useState } from 'react';
import { CheckCircle2, CreditCard, Globe, Landmark, ShieldCheck, Wallet } from 'lucide-react';
import { COUNTRY_PAYMENT_PROFILES, SUBSCRIPTION_PLANS } from '../../data/payments.seed';
import { formatMoney } from '../../services/formatters';
import { paymentRegistry, type CheckoutIntentResult } from '../../services/paymentGateway';
import type { CountryCode, PaymentMethod, SubscriptionPlan } from '../../types';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';

const COUNTRY_LIST: CountryCode[] = ['IQ', 'SA', 'AE', 'JO', 'EG', 'INTL'];

export function PaymentsSection() {
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>('IQ');
  const [checkoutPlan, setCheckoutPlan] = useState<SubscriptionPlan | null>(null);
  const [selectedMethodId, setSelectedMethodId] = useState<string>('');
  const [subscriberPhone, setSubscriberPhone] = useState('');
  const [intentResult, setIntentResult] = useState<CheckoutIntentResult | null>(null);
  const [checkoutError, setCheckoutError] = useState<string>('');

  const profile = paymentRegistry.getCountryProfile(selectedCountry);

  const openCheckout = (plan: SubscriptionPlan) => {
    setCheckoutPlan(plan);
    setSelectedMethodId(profile.methods[0]?.id ?? '');
    setIntentResult(null);
    setCheckoutError('');
  };

  const handleConfirmIntent = async () => {
    if (!checkoutPlan || !selectedMethodId) return;
    try {
      setCheckoutError('');
      const result = await paymentRegistry.createSubscriptionIntent({
        countryCode: selectedCountry,
        planId: checkoutPlan.id,
        methodId: selectedMethodId,
        subscriberPhone,
      });
      setIntentResult(result);
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'تعذر تهيئة عملية الدفع.');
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

  return (
    <section className="space-y-6">
      {/* Header + Country Switcher */}
      <div className="rounded-2xl border border-subtle bg-surface p-5 shadow-card sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <span className="inline-block rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
              إدارة الاشتراكات وبوابات الدفع
            </span>
            <h1 className="mt-2 text-xl font-bold tracking-tight text-ink-primary sm:text-2xl">
              الباقات الشهرية وطرق الدفع حسب الدولة والعملة
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
              تتكيف الأسعار والمحافظ الإلكترونية والبطاقات المصرفية تلقائياً حسب دولتك، مع بنية
              برمجية معيارية لربط البوابات الحية بسهولة.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-subtle bg-elevated/70 px-3.5 py-2 text-xs">
            <Globe className="h-4 w-4 text-accent" />
            <span className="text-ink-muted">العملة المعتمدة:</span>
            <span className="font-bold text-ink-primary">{profile.currencyLabel}</span>
          </div>
        </div>

        {/* Country Selector Pills */}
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
                اختيار الباقة وطريقة الدفع
              </button>
            </div>
          );
        })}
      </div>

      {/* Supported Methods for Selected Country */}
      <div className="rounded-2xl border border-subtle bg-surface p-5 shadow-card sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-ink-primary">
              طرق الدفع المتاحة في {profile.countryName}
            </h2>
            <p className="text-xs text-ink-muted">
              محافظ محلية، بطاقات مصرفية، وتحويلات مدعومة عبر سجل بوابات الدفع المعياري
            </p>
          </div>
          <Badge tone="success">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>جاهز للتكامل مع بوابات الدفع</span>
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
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

      {/* Checkout Preview Modal */}
      <Modal
        open={Boolean(checkoutPlan)}
        onClose={() => setCheckoutPlan(null)}
        title={checkoutPlan ? `تفعيل: ${checkoutPlan.title}` : ''}
        subtitle={`${profile.countryName} • الاشتراك الشهري: ${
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
                اختر وسيلة الدفع المناسبة في {profile.countryName}
              </label>
              <div className="space-y-2">
                {profile.methods.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMethodId(m.id)}
                    className={`calm-transition flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-right text-xs ${
                      selectedMethodId === m.id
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

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                رقم الهاتف المرتبط بالمحفظة أو الحساب (اختياري)
              </label>
              <input
                type="tel"
                dir="ltr"
                value={subscriberPhone}
                onChange={(e) => setSubscriberPhone(e.target.value)}
                placeholder="0770..."
                className="num-tabular w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-left text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
              />
            </div>

            {checkoutError && <p className="text-xs text-rose-500">{checkoutError}</p>}

            {intentResult && (
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                <p className="font-bold">مرجع العملية: {intentResult.intentId}</p>
                <p className="mt-1">{intentResult.summary}</p>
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
                onClick={handleConfirmIntent}
                className="rounded-xl bg-accent px-5 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
              >
                إنشاء طلب الاشتراك
              </button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
