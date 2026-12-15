import crypto from 'node:crypto';
import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { env } from '../config/env.js';
import { buildAuthMiddleware } from '../middleware/auth.js';
import { maskAccountReference, verifyHmacSignature } from '../security/crypto.js';
import {
  COUNTRY_PAYMENT_CATALOG,
  SUBSCRIPTION_PLANS,
  type CountryCode,
} from '../services/paymentCatalog.js';
import {
  getLatestUserSubscription,
  toSubscriptionView,
  type SubscriptionRow,
} from '../services/subscriptionService.js';
import type { TelegramService } from '../services/telegramService.js';
import { sanitizeText } from '../services/validation.js';

interface BoundMethodRow {
  id: string;
  user_id: string;
  country_code: string;
  provider_code: string;
  method_label: string;
  account_reference_masked: string;
  is_default: number;
  created_at: string;
}

function mapBoundMethod(row: BoundMethodRow) {
  return {
    id: row.id,
    countryCode: row.country_code,
    providerCode: row.provider_code,
    methodLabel: row.method_label,
    accountReferenceMasked: row.account_reference_masked,
    isDefault: Boolean(row.is_default),
    createdAt: row.created_at,
  };
}

export function createPaymentsRouter(db: DatabaseSync, telegram: TelegramService): Router {
  const router = Router();
  const { requireAuth } = buildAuthMiddleware(db);

  // Public catalog of countries, currencies, plans & supported methods
  router.get('/payments/catalog', (_req, res) => {
    res.json({
      plans: SUBSCRIPTION_PLANS,
      countries: COUNTRY_PAYMENT_CATALOG,
    });
  });

  // Bound payment methods for current user
  router.get('/payments/methods', requireAuth, (req, res) => {
    const rows = db
      .prepare('SELECT * FROM payment_methods_bound WHERE user_id = ? ORDER BY created_at DESC')
      .all(req.authUser!.id) as unknown as BoundMethodRow[];

    res.json({ methods: rows.map(mapBoundMethod) });
  });

  router.post('/payments/methods', requireAuth, (req, res) => {
    const user = req.authUser!;
    const body = (req.body ?? {}) as Record<string, unknown>;

    const countryCode = sanitizeText(body.countryCode) as CountryCode;
    const providerCode = sanitizeText(body.providerCode);
    const accountReference = sanitizeText(body.accountReference);

    const profile = COUNTRY_PAYMENT_CATALOG[countryCode];
    if (!profile) {
      res.status(400).json({ error: 'الدولة المختارة غير مدعومة.' });
      return;
    }

    const catalogMethod = profile.methods.find((m) => m.providerCode === providerCode);
    if (!catalogMethod) {
      res.status(400).json({ error: 'وسيلة الدفع غير مدعومة لهذه الدولة.' });
      return;
    }

    if (accountReference.length < 4) {
      res.status(400).json({
        error: 'يرجى إدخال رقم المحفظة أو آخر 4 أرقام من البطاقة أو الحساب البنكي.',
      });
      return;
    }

    const methodId = `pm-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const masked = maskAccountReference(accountReference);

    db.prepare('UPDATE payment_methods_bound SET is_default = 0 WHERE user_id = ?').run(user.id);
    db.prepare(`
      INSERT INTO payment_methods_bound (
        id, user_id, country_code, provider_code, method_label,
        account_reference_masked, is_default, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 1, ?)
    `).run(methodId, user.id, countryCode, providerCode, catalogMethod.name, masked, now);

    const created = db
      .prepare('SELECT * FROM payment_methods_bound WHERE id = ?')
      .get(methodId) as unknown as BoundMethodRow;

    res.status(201).json({ method: mapBoundMethod(created) });
  });

  router.delete('/payments/methods/:id', requireAuth, (req, res) => {
    const methodId = String(req.params.id);
    const existing = db
      .prepare('SELECT user_id FROM payment_methods_bound WHERE id = ?')
      .get(methodId) as { user_id: string } | undefined;

    if (!existing) {
      res.status(404).json({ error: 'وسيلة الدفع غير موجودة.' });
      return;
    }
    if (existing.user_id !== req.authUser!.id) {
      res.status(403).json({ error: 'غير مصرح بحذف هذه الوسيلة.' });
      return;
    }

    db.prepare('DELETE FROM payment_methods_bound WHERE id = ?').run(methodId);
    res.json({ deleted: true, id: methodId });
  });

  // Current subscription & history for authenticated user (server-computed status)
  router.get('/subscriptions/current', requireAuth, (req, res) => {
    const userId = req.authUser!.id;
    const current = getLatestUserSubscription(db, userId);
    const rows = db
      .prepare('SELECT * FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 10')
      .all(userId) as unknown as SubscriptionRow[];

    res.json({
      current,
      history: rows.map(toSubscriptionView),
    });
  });

  // Request subscription activation: ALWAYS creates `pending_review` (cannot self-activate!)
  router.post('/subscriptions/request', requireAuth, async (req, res) => {
    const user = req.authUser!;
    const body = (req.body ?? {}) as Record<string, unknown>;

    const countryCode = sanitizeText(body.countryCode) as CountryCode;
    const planId = sanitizeText(body.planId);
    const providerCode = sanitizeText(body.providerCode);
    const paymentReference = sanitizeText(body.paymentReference);
    const paymentMethodId =
      typeof body.paymentMethodId === 'string' && body.paymentMethodId.trim()
        ? body.paymentMethodId.trim()
        : null;

    const profile = COUNTRY_PAYMENT_CATALOG[countryCode];
    if (!profile) {
      res.status(400).json({ error: 'الدولة غير مدعومة.' });
      return;
    }

    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === planId);
    if (!plan) {
      res.status(400).json({ error: 'الباقة المختارة غير صالحة.' });
      return;
    }

    const method = profile.methods.find((m) => m.providerCode === providerCode);
    if (!method) {
      res.status(400).json({ error: 'وسيلة الدفع المختارة غير صالحة لهذه الدولة.' });
      return;
    }

    if (paymentReference.length < 4) {
      res.status(400).json({
        error: 'يرجى إدخال رقم الحوالة أو مرجع عملية الدفع للتحقق منه في الخادم.',
      });
      return;
    }

    if (paymentMethodId) {
      const bound = db
        .prepare('SELECT id, user_id FROM payment_methods_bound WHERE id = ?')
        .get(paymentMethodId) as { id: string; user_id: string } | undefined;
      if (!bound || bound.user_id !== user.id) {
        res.status(403).json({ error: 'وسيلة الدفع المرتبطة لا تعود لهذا الحساب.' });
        return;
      }
    }

    const dupReference = db
      .prepare('SELECT id FROM subscriptions WHERE provider_code = ? AND payment_reference = ?')
      .get(providerCode, paymentReference) as { id: string } | undefined;
    if (dupReference) {
      res.status(409).json({
        error: 'رقم الحوالة أو مرجع الدفع مستخدم مسبقاً. يرجى إدخال مرجع جديد.',
      });
      return;
    }

    const existingPending = db
      .prepare(
        "SELECT id FROM subscriptions WHERE user_id = ? AND plan_id = ? AND status = 'pending_review'"
      )
      .get(user.id, plan.id) as { id: string } | undefined;
    if (existingPending) {
      res.status(409).json({
        error: 'لديك طلب اشتراك قيد المراجعة لهذه الباقة بالفعل. يرجى انتظار المراجعة.',
      });
      return;
    }

    // Server determines canonical amount and forces status = 'pending_review'
    const canonicalAmount = profile.planPrices[plan.id];
    const subId = `sub-${crypto.randomUUID()}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO subscriptions (
        id, user_id, plan_id, country_code, currency, amount, provider_code,
        payment_method_id, payment_reference, status, started_at, renews_at,
        grace_until, verified_by_admin_id, admin_note, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_review', NULL, NULL, NULL, NULL, NULL, ?, ?)
    `).run(
      subId,
      user.id,
      plan.id,
      countryCode,
      profile.currency,
      canonicalAmount,
      providerCode,
      paymentMethodId,
      paymentReference,
      now,
      now
    );

    const created = db
      .prepare('SELECT * FROM subscriptions WHERE id = ?')
      .get(subId) as unknown as SubscriptionRow;

    const telegramNotification = await telegram.notifySubscriptionRequest({
      subscriptionId: subId,
      userSerial: user.serialNumber,
      userName: user.fullName,
      planId: plan.title,
      countryCode: profile.countryName,
      amount: canonicalAmount,
      currency: profile.currency,
      providerCode: method.name,
      paymentReference,
    });

    res.status(201).json({
      subscription: toSubscriptionView(created),
      telegramNotification,
      message:
        'تم تسجيل طلب الاشتراك بحالة "قيد المراجعة". سيتم تفعيله تلقائياً بعد التحقق من الدفع عبر الخادم أو الإدارة.',
    });
  });

  // Server-to-server signed webhook for automated gateway verification
  router.post('/payments/webhook/:provider', (req, res) => {
    const signature = String(req.headers['x-payment-signature'] ?? '');
    const rawBody = req.rawBody ?? JSON.stringify(req.body ?? {});

    if (!signature || !verifyHmacSignature(rawBody, signature, env.paymentWebhookSecret)) {
      res.status(401).json({ error: 'Invalid payment webhook signature.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const subscriptionId = sanitizeText(body.subscriptionId);
    const eventStatus = sanitizeText(body.eventStatus);

    if (!subscriptionId) {
      res.status(400).json({ error: 'subscriptionId is required.' });
      return;
    }

    const existing = db
      .prepare('SELECT * FROM subscriptions WHERE id = ?')
      .get(subscriptionId) as unknown as SubscriptionRow | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Subscription not found.' });
      return;
    }

    const now = new Date();
    const nowIso = now.toISOString();

    if (eventStatus === 'paid' || eventStatus === 'active') {
      const renewsAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
      const graceUntil = new Date(now.getTime() + 33 * 24 * 60 * 60 * 1000).toISOString();
      db.prepare(`
        UPDATE subscriptions
        SET status = 'active', started_at = ?, renews_at = ?, grace_until = ?,
            admin_note = 'تم التفعيل التلقائي عبر Webhook بوابة الدفع', updated_at = ?
        WHERE id = ?
      `).run(nowIso, renewsAt, graceUntil, nowIso, subscriptionId);
    } else if (eventStatus === 'failed' || eventStatus === 'rejected') {
      db.prepare(`
        UPDATE subscriptions
        SET status = 'rejected', admin_note = 'فشل التحقق من بوابة الدفع', updated_at = ?
        WHERE id = ?
      `).run(nowIso, subscriptionId);
    }

    const updated = db
      .prepare('SELECT * FROM subscriptions WHERE id = ?')
      .get(subscriptionId) as unknown as SubscriptionRow;

    res.json({ subscription: toSubscriptionView(updated) });
  });

  return router;
}
