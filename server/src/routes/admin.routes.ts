import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { buildAuthMiddleware } from '../middleware/auth.js';
import { decryptField } from '../security/crypto.js';
import { toSubscriptionView, type SubscriptionRow } from '../services/subscriptionService.js';
import type { TelegramService } from '../services/telegramService.js';
import { sanitizeText } from '../services/validation.js';

export function createAdminRouter(db: DatabaseSync, telegram: TelegramService): Router {
  const router = Router();
  const { requireAuth, requireRole } = buildAuthMiddleware(db);

  router.use(requireAuth, requireRole('admin'));

  router.get('/overview', (_req, res) => {
    const usersTotal = (db.prepare('SELECT COUNT(*) AS c FROM users').get() as { c: number }).c;
    const workersTotal = (
      db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'worker'").get() as { c: number }
    ).c;
    const employersTotal = (
      db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'employer'").get() as { c: number }
    ).c;
    const oppsTotal = (db.prepare('SELECT COUNT(*) AS c FROM opportunities').get() as { c: number })
      .c;
    const projectsTotal = (
      db.prepare('SELECT COUNT(*) AS c FROM projects_for_sale').get() as { c: number }
    ).c;
    const pendingSubs = (
      db
        .prepare("SELECT COUNT(*) AS c FROM subscriptions WHERE status = 'pending_review'")
        .get() as { c: number }
    ).c;
    const activeSubs = (
      db.prepare("SELECT COUNT(*) AS c FROM subscriptions WHERE status = 'active'").get() as {
        c: number;
      }
    ).c;

    res.json({
      stats: {
        usersTotal: Number(usersTotal),
        workersTotal: Number(workersTotal),
        employersTotal: Number(employersTotal),
        opportunitiesTotal: Number(oppsTotal),
        projectsTotal: Number(projectsTotal),
        pendingSubscriptions: Number(pendingSubs),
        activeSubscriptions: Number(activeSubs),
      },
    });
  });

  // Admin-only full user list with decrypted protected fields
  router.get('/users', (_req, res) => {
    const rows = db
      .prepare(`
        SELECT id, serial_number, role, status, full_name, phone,
               national_id_encrypted, governorate, residence_address_encrypted,
               sector_focus, created_at
        FROM users
        ORDER BY serial_number DESC
      `)
      .all();

    res.json({
      users: rows.map((r) => ({
        id: r.id,
        serialNumber: Number(r.serial_number),
        serialLabel: `المستخدم #${r.serial_number}`,
        role: r.role,
        status: r.status,
        fullName: r.full_name,
        phone: r.phone,
        nationalId: decryptField(String(r.national_id_encrypted)),
        governorate: r.governorate,
        residenceAddress: decryptField(String(r.residence_address_encrypted)),
        sectorFocus: r.sector_focus,
        createdAt: r.created_at,
      })),
    });
  });

  router.patch('/users/:id/status', (req, res) => {
    const targetId = String(req.params.id);
    const nextStatus = (req.body as Record<string, unknown> | undefined)?.status;

    if (nextStatus !== 'active' && nextStatus !== 'suspended' && nextStatus !== 'pending') {
      res.status(400).json({ error: 'حالة المستخدم غير صالحة.' });
      return;
    }

    if (targetId === req.authUser!.id && nextStatus === 'suspended') {
      res.status(400).json({ error: 'لا يمكنك إيقاف حساب الإدارة النشط حالياً.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(targetId) as
      | { id: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'المستخدم غير موجود.' });
      return;
    }

    db.prepare('UPDATE users SET status = ?, updated_at = ? WHERE id = ?').run(
      nextStatus,
      new Date().toISOString(),
      targetId
    );

    res.json({ id: targetId, status: nextStatus });
  });

  router.get('/listings', (_req, res) => {
    const opportunities = db
      .prepare(`
        SELECT o.id, o.ref_code, o.title, o.role_band, o.sector, o.intent, o.shift_type,
               o.governorate, o.status, o.verified, o.featured, o.posted_at,
               u.serial_number AS owner_serial, u.full_name AS owner_name
        FROM opportunities o
        JOIN users u ON u.id = o.owner_user_id
        ORDER BY o.posted_at DESC
      `)
      .all();

    const projects = db
      .prepare(`
        SELECT p.id, p.ref_code, p.title, p.sector, p.asking_price, p.currency,
               p.governorate, p.listing_status, p.moderation_status, p.posted_at,
               u.serial_number AS owner_serial, u.full_name AS owner_user_name
        FROM projects_for_sale p
        JOIN users u ON u.id = p.owner_user_id
        ORDER BY p.posted_at DESC
      `)
      .all();

    res.json({ opportunities, projects });
  });

  router.patch('/opportunities/:id/moderate', (req, res) => {
    const id = String(req.params.id);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const existing = db.prepare('SELECT id, status, verified, featured FROM opportunities WHERE id = ?').get(id) as
      | { id: string; status: string; verified: number; featured: number }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: 'الإعلان غير موجود.' });
      return;
    }

    const status =
      body.status === 'active' || body.status === 'paused' || body.status === 'rejected'
        ? body.status
        : existing.status;
    const verified = typeof body.verified === 'boolean' ? (body.verified ? 1 : 0) : existing.verified;
    const featured = typeof body.featured === 'boolean' ? (body.featured ? 1 : 0) : existing.featured;

    db.prepare(
      'UPDATE opportunities SET status = ?, verified = ?, featured = ?, updated_at = ? WHERE id = ?'
    ).run(status, verified, featured, new Date().toISOString(), id);

    res.json({ id, status, verified: Boolean(verified), featured: Boolean(featured) });
  });

  router.patch('/projects/:id/moderate', (req, res) => {
    const id = String(req.params.id);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const existing = db
      .prepare('SELECT id, moderation_status FROM projects_for_sale WHERE id = ?')
      .get(id) as { id: string; moderation_status: string } | undefined;

    if (!existing) {
      res.status(404).json({ error: 'المشروع غير موجود.' });
      return;
    }

    const moderationStatus =
      body.moderationStatus === 'active' ||
      body.moderationStatus === 'paused' ||
      body.moderationStatus === 'rejected'
        ? body.moderationStatus
        : existing.moderation_status;

    db.prepare('UPDATE projects_for_sale SET moderation_status = ?, updated_at = ? WHERE id = ?').run(
      moderationStatus,
      new Date().toISOString(),
      id
    );

    res.json({ id, moderationStatus });
  });

  router.get('/subscriptions', (_req, res) => {
    const rows = db
      .prepare(`
        SELECT s.*, u.serial_number AS user_serial, u.full_name AS user_name,
               u.phone AS user_phone, u.role AS user_role
        FROM subscriptions s
        JOIN users u ON u.id = s.user_id
        ORDER BY s.created_at DESC
      `)
      .all() as unknown as Array<
      SubscriptionRow & {
        user_serial: number;
        user_name: string;
        user_phone: string;
        user_role: string;
      }
    >;

    res.json({
      subscriptions: rows.map((r) => ({
        ...toSubscriptionView(r),
        userSerial: Number(r.user_serial),
        userName: r.user_name,
        userPhone: r.user_phone,
        userRole: r.user_role,
      })),
    });
  });

  router.patch('/subscriptions/:id/review', (req, res) => {
    const admin = req.authUser!;
    const subId = String(req.params.id);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const targetStatus = body.status;
    const adminNote = sanitizeText(body.adminNote) || null;

    if (
      targetStatus !== 'active' &&
      targetStatus !== 'grace_period' &&
      targetStatus !== 'expired' &&
      targetStatus !== 'rejected'
    ) {
      res.status(400).json({ error: 'حالة المراجعة غير صالحة.' });
      return;
    }

    const existing = db
      .prepare('SELECT * FROM subscriptions WHERE id = ?')
      .get(subId) as unknown as SubscriptionRow | undefined;
    if (!existing) {
      res.status(404).json({ error: 'الاشتراك غير موجود.' });
      return;
    }

    const now = new Date();
    const nowIso = now.toISOString();

    let startedAt = existing.started_at;
    let renewsAt = existing.renews_at;
    let graceUntil = existing.grace_until;

    if (targetStatus === 'active') {
      startedAt = startedAt ?? nowIso;
      renewsAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
      graceUntil = new Date(now.getTime() + 33 * 24 * 60 * 60 * 1000).toISOString();
    } else if (targetStatus === 'grace_period') {
      graceUntil = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString();
    }

    db.prepare(`
      UPDATE subscriptions
      SET status = ?, started_at = ?, renews_at = ?, grace_until = ?,
          verified_by_admin_id = ?, admin_note = ?, updated_at = ?
      WHERE id = ?
    `).run(
      targetStatus,
      startedAt,
      renewsAt,
      graceUntil,
      admin.id,
      adminNote,
      nowIso,
      subId
    );

    const updated = db
      .prepare('SELECT * FROM subscriptions WHERE id = ?')
      .get(subId) as unknown as SubscriptionRow;

    res.json({ subscription: toSubscriptionView(updated) });
  });

  router.get('/telegram-logs', (_req, res) => {
    const logs = db
      .prepare('SELECT * FROM telegram_logs ORDER BY created_at DESC LIMIT 40')
      .all();
    res.json({ logs });
  });

  router.post('/telegram-test', async (req, res) => {
    const result = await telegram.sendTestPing(req.authUser!.serialNumber);
    res.json({ telegramNotification: result });
  });

  return router;
}
