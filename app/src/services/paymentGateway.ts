import { COUNTRY_PAYMENT_PROFILES, SUBSCRIPTION_PLANS } from '../data/payments.seed';
import type {
  CountryCode,
  CountryPaymentProfile,
  CurrencyCode,
  PaymentMethod,
  SubscriptionPlan,
} from '../types';

export interface CheckoutIntentInput {
  countryCode: CountryCode;
  planId: string;
  methodId: string;
  subscriberPhone?: string;
}

export interface CheckoutIntentResult {
  intentId: string;
  providerCode: string;
  amount: number;
  currency: CurrencyCode;
  mode: 'sandbox' | 'live';
  status: 'ready';
  summary: string;
}

export interface PaymentAdapter {
  providerCode: string;
  displayName: string;
  createIntent(input: {
    plan: SubscriptionPlan;
    method: PaymentMethod;
    amount: number;
    currency: CurrencyCode;
    subscriberPhone?: string;
  }): Promise<CheckoutIntentResult>;
}

class DefaultSandboxAdapter implements PaymentAdapter {
  providerCode: string;
  displayName: string;

  constructor(providerCode: string, displayName: string) {
    this.providerCode = providerCode;
    this.displayName = displayName;
  }

  async createIntent(input: {
    plan: SubscriptionPlan;
    method: PaymentMethod;
    amount: number;
    currency: CurrencyCode;
  }): Promise<CheckoutIntentResult> {
    const suffix = Math.floor(100000 + Math.random() * 900000);
    return {
      intentId: `PAY-${this.providerCode.toUpperCase()}-${suffix}`,
      providerCode: this.providerCode,
      amount: input.amount,
      currency: input.currency,
      mode: 'sandbox',
      status: 'ready',
      summary: `تم تهيئة طلب اشتراك "${input.plan.title}" عبر ${input.method.name} بنجاح (وضع التهيئة المعياري).`,
    };
  }
}

export class PaymentGatewayRegistry {
  private adapters = new Map<string, PaymentAdapter>();

  registerAdapter(adapter: PaymentAdapter): void {
    this.adapters.set(adapter.providerCode, adapter);
  }

  getCountryProfile(countryCode: CountryCode): CountryPaymentProfile {
    return COUNTRY_PAYMENT_PROFILES[countryCode] ?? COUNTRY_PAYMENT_PROFILES.IQ;
  }

  getMethodsForCountry(countryCode: CountryCode): PaymentMethod[] {
    return this.getCountryProfile(countryCode).methods;
  }

  getPlans(): SubscriptionPlan[] {
    return SUBSCRIPTION_PLANS;
  }

  async createSubscriptionIntent(input: CheckoutIntentInput): Promise<CheckoutIntentResult> {
    const profile = this.getCountryProfile(input.countryCode);
    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === input.planId);
    const method = profile.methods.find((m) => m.id === input.methodId);

    if (!plan) {
      throw new Error('الخطة المختارة غير موجودة.');
    }
    if (!method) {
      throw new Error('وسيلة الدفع المختارة غير متاحة لهذه الدولة.');
    }

    const amount = profile.planPrices[plan.id] ?? 0;
    const adapter =
      this.adapters.get(method.providerCode) ??
      new DefaultSandboxAdapter(method.providerCode, method.name);

    return adapter.createIntent({
      plan,
      method,
      amount,
      currency: profile.currency,
      subscriberPhone: input.subscriberPhone,
    });
  }
}

export const paymentRegistry = new PaymentGatewayRegistry();
