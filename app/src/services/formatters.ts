import type { CurrencyCode } from '../types';

const CURRENCY_LABELS: Record<CurrencyCode, string> = {
  IQD: 'د.ع',
  SAR: 'ر.س',
  AED: 'د.إ',
  JOD: 'د.أ',
  EGP: 'ج.م',
  USD: '$',
};

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(Math.round(value));
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const formatted = formatNumber(amount);
  const symbol = CURRENCY_LABELS[currency] ?? currency;
  return currency === 'USD' ? `$${formatted}` : `${formatted} ${symbol}`;
}

export function formatSalaryRange(min: number, max: number, currency: CurrencyCode): string {
  if (min <= 0 && max <= 0) return 'يُحدد عند المقابلة';
  if (min === max || max <= 0) return formatMoney(min, currency);
  const symbol = CURRENCY_LABELS[currency] ?? currency;
  if (currency === 'USD') {
    return `$${formatNumber(min)} – $${formatNumber(max)}`;
  }
  return `${formatNumber(min)} – ${formatNumber(max)} ${symbol}`;
}

export function formatRelativeDate(isoDate: string): string {
  const timestamp = Date.parse(isoDate);
  if (Number.isNaN(timestamp)) return 'حديثاً';
  const diffHours = Math.max(0, Math.floor((Date.now() - timestamp) / (1000 * 60 * 60)));
  if (diffHours < 1) return 'الآن';
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'منذ يوم واحد';
  if (diffDays === 2) return 'منذ يومين';
  if (diffDays <= 10) return `منذ ${diffDays} أيام`;
  return new Date(timestamp).toLocaleDateString('ar-IQ', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
