import type { DatabaseSync } from 'node:sqlite';

export type SubscriptionStatus =
  | 'active'
  | 'pending_review'
  | 'expired'
  | 'grace_period'
  | 'rejected';

export interface SubscriptionRow {
  id: string;
  user_id: string;
  plan_id: string;
  country_code: string;
  currency: string;
  amount: number;
  provider_code: string;
  payment_method_id: string | null;
  payment_reference: string;
  status: SubscriptionStatus;
  started_at: string | null;
  renews_at: string | null;
  grace_until: string | null;
  verified_by_admin_id: string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComputedSubscriptionView {
  id: string;
  userId: string;
  planId: string;
  countryCode: string;
  currency: string;
  amount: number;
  providerCode: string;
  paymentMethodId: string | null;
  paymentReference: string;
  status: SubscriptionStatus;
  startedAt: string | null;
  renewsAt: string | null;
  graceUntil: string | null;
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export function computeEffectiveStatus(
  row: Pick<SubscriptionRow, 'status' | 'renews_at' | 'grace_until'>,
  nowMs = Date.now()
): SubscriptionStatus {
  if (row.status === 'pending_review' || row.status === 'rejected' || row.status === 'expired') {
    return row.status;
  }

  const renewsMs = row.renews_at ? Date.parse(row.renews_at) : Number.NaN;
  const graceMs = row.grace_until ? Date.parse(row.grace_until) : Number.NaN;

  if (row.status === 'active' && !Number.isNaN(renewsMs) && nowMs > renewsMs) {
    if (!Number.isNaN(graceMs) && nowMs <= graceMs) {
      return 'grace_period';
    }
    return 'expired';
  }

  if (row.status === 'grace_period' && !Number.isNaN(graceMs) && nowMs > graceMs) {
    return 'expired';
  }

  return row.status;
}

export function toSubscriptionView(row: SubscriptionRow): ComputedSubscriptionView {
  return {
    id: row.id,
    userId: row.user_id,
    planId: row.plan_id,
    countryCode: row.country_code,
    currency: row.currency,
    amount: Number(row.amount),
    providerCode: row.provider_code,
    paymentMethodId: row.payment_method_id,
    paymentReference: row.payment_reference,
    status: computeEffectiveStatus(row),
    startedAt: row.started_at,
    renewsAt: row.renews_at,
    graceUntil: row.grace_until,
    adminNote: row.admin_note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getLatestUserSubscription(
  db: DatabaseSync,
  userId: string
): ComputedSubscriptionView | null {
  const row = db
    .prepare(
      `SELECT * FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`
    )
    .get(userId) as unknown as SubscriptionRow | undefined;

  if (!row) return null;
  return toSubscriptionView(row);
}
