import crypto from 'node:crypto';
import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { buildAuthMiddleware } from '../middleware/auth.js';
import type { TelegramService } from '../services/telegramService.js';
import {
  ALLOWED_CURRENCIES,
  ALLOWED_SECTORS,
  ALLOWED_SHIFTS,
  sanitizeText,
} from '../services/validation.js';

interface ProjectRow {
  id: string;
  ref_code: string;
  owner_user_id: string;
  title: string;
  sector: string;
  asking_price: number;
  currency: string;
  monthly_revenue_estimate: string;
  governorate: string;
  district: string;
  area_sqm: number;
  staff_capacity: number;
  shift_operation: 'single_shift' | 'double_shift' | 'flexible';
  owner_name: string;
  summary: string;
  included_assets_json: string;
  listing_status: 'available' | 'negotiable';
  moderation_status: 'active' | 'paused' | 'rejected';
  posted_at: string;
}

function mapProject(row: ProjectRow, includeOwner = false) {
  let includedAssets: string[] = [];
  try {
    includedAssets = JSON.parse(row.included_assets_json) as string[];
  } catch {
    includedAssets = [];
  }

  return {
    id: row.id,
    refCode: row.ref_code,
    ...(includeOwner ? { ownerUserId: row.owner_user_id } : {}),
    title: row.title,
    sector: row.sector,
    askingPrice: Number(row.asking_price),
    currency: row.currency,
    monthlyRevenueEstimate: row.monthly_revenue_estimate,
    governorate: row.governorate,
    district: row.district,
    areaSqm: Number(row.area_sqm),
    staffCapacity: Number(row.staff_capacity),
    shiftOperation: row.shift_operation,
    ownerName: row.owner_name,
    summary: row.summary,
    includedAssets,
    status: row.listing_status,
    moderationStatus: row.moderation_status,
    postedAt: row.posted_at,
  };
}

export function createProjectsRouter(db: DatabaseSync, telegram: TelegramService): Router {
  const router = Router();
  const { requireAuth, requireRole } = buildAuthMiddleware(db);

  // Public list of active projects for sale
  router.get('/', (_req, res) => {
    const rows = db
      .prepare("SELECT * FROM projects_for_sale WHERE moderation_status = 'active' ORDER BY posted_at DESC")
      .all() as unknown as ProjectRow[];

    res.json({ items: rows.map((r) => mapProject(r, false)) });
  });

  // Employer's own projects
  router.get('/mine', requireAuth, requireRole('employer', 'admin'), (req, res) => {
    const rows = db
      .prepare('SELECT * FROM projects_for_sale WHERE owner_user_id = ? ORDER BY posted_at DESC')
      .all(req.authUser!.id) as unknown as ProjectRow[];

    res.json({ items: rows.map((r) => mapProject(r, true)) });
  });

  // Only Employer or Admin can create projects for sale
  router.post('/', requireAuth, requireRole('employer', 'admin'), async (req, res) => {
    const user = req.authUser!;
    const body = (req.body ?? {}) as Record<string, unknown>;

    const title = sanitizeText(body.title);
    const sector = sanitizeText(body.sector);
    const askingPrice = Number(body.askingPrice) || 0;
    const currency = sanitizeText(body.currency) || 'IQD';
    const monthlyRevenueEstimate = sanitizeText(body.monthlyRevenueEstimate);
    const governorate = sanitizeText(body.governorate) || user.governorate;
    const district = sanitizeText(body.district);
    const areaSqm = Math.max(20, Number(body.areaSqm) || 100);
    const staffCapacity = Math.max(1, Number(body.staffCapacity) || 4);
    const shiftOperation = sanitizeText(body.shiftOperation) || 'double_shift';
    const ownerName = sanitizeText(body.ownerName) || user.fullName;
    const summary = sanitizeText(body.summary);
    const listingStatus = body.status === 'available' ? 'available' : 'negotiable';
    const assetsInput = Array.isArray(body.includedAssets)
      ? body.includedAssets.map((a) => sanitizeText(a)).filter(Boolean)
      : [];

    const errors: Record<string, string> = {};
    if (title.length < 6) errors.title = 'عنوان المشروع قصير جداً.';
    if (!ALLOWED_SECTORS.has(sector)) errors.sector = 'القطاع غير صالح.';
    if (askingPrice <= 0) errors.askingPrice = 'أدخل السعر المطلوب للمشروع.';
    if (!ALLOWED_CURRENCIES.has(currency)) errors.currency = 'العملة غير مدعومة.';
    if (monthlyRevenueEstimate.length < 3) {
      errors.monthlyRevenueEstimate = 'أدخل تقدير الدخل الشهري.';
    }
    if (district.length < 2) errors.district = 'حدد المنطقة أو الشارع.';
    if (!ALLOWED_SHIFTS.has(shiftOperation)) errors.shiftOperation = 'نظام التشغيل غير صالح.';
    if (summary.length < 12) errors.summary = 'أضف وصفاً واضحاً للمشروع لا يقل عن 12 حرفاً.';

    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: 'يرجى استكمال بيانات المشروع بشكل صحيح.', errors });
      return;
    }

    const id = `prj-${crypto.randomUUID()}`;
    const refCode = `WC-PRJ-${Math.floor(300 + Math.random() * 699)}`;
    const now = new Date().toISOString();
    const assets = assetsInput.length > 0 ? assetsInput : ['تجهيزات ومعدات تشغيل متكاملة'];

    db.prepare(`
      INSERT INTO projects_for_sale (
        id, ref_code, owner_user_id, title, sector, asking_price, currency,
        monthly_revenue_estimate, governorate, district, area_sqm, staff_capacity,
        shift_operation, owner_name, summary, included_assets_json, listing_status,
        moderation_status, posted_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)
    `).run(
      id,
      refCode,
      user.id,
      title,
      sector,
      askingPrice,
      currency,
      monthlyRevenueEstimate,
      governorate,
      district,
      areaSqm,
      staffCapacity,
      shiftOperation,
      ownerName,
      summary,
      JSON.stringify(assets),
      listingStatus,
      now,
      now
    );

    const created = db
      .prepare('SELECT * FROM projects_for_sale WHERE id = ?')
      .get(id) as unknown as ProjectRow;

    const telegramNotification = await telegram.notifyNewProject({
      refCode,
      title,
      askingPrice,
      currency,
      governorate,
      ownerSerial: user.serialNumber,
      ownerName: user.fullName,
    });

    res.status(201).json({
      project: mapProject(created, true),
      telegramNotification,
    });
  });

  router.patch('/:id', requireAuth, requireRole('employer', 'admin'), (req, res) => {
    const user = req.authUser!;
    const id = String(req.params.id);
    const existing = db
      .prepare('SELECT * FROM projects_for_sale WHERE id = ?')
      .get(id) as unknown as ProjectRow | undefined;

    if (!existing) {
      res.status(404).json({ error: 'المشروع غير موجود.' });
      return;
    }

    if (existing.owner_user_id !== user.id && user.role !== 'admin') {
      res.status(403).json({ error: 'لا تملك صلاحية تعديل هذا المشروع.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const nextMod =
      body.moderationStatus === 'paused' || body.moderationStatus === 'active'
        ? body.moderationStatus
        : existing.moderation_status;
    const nextListing =
      body.status === 'available' || body.status === 'negotiable'
        ? body.status
        : existing.listing_status;

    db.prepare(
      'UPDATE projects_for_sale SET moderation_status = ?, listing_status = ?, updated_at = ? WHERE id = ?'
    ).run(nextMod, nextListing, new Date().toISOString(), id);

    const updated = db
      .prepare('SELECT * FROM projects_for_sale WHERE id = ?')
      .get(id) as unknown as ProjectRow;
    res.json({ project: mapProject(updated, true) });
  });

  router.delete('/:id', requireAuth, requireRole('employer', 'admin'), (req, res) => {
    const user = req.authUser!;
    const id = String(req.params.id);
    const existing = db
      .prepare('SELECT owner_user_id FROM projects_for_sale WHERE id = ?')
      .get(id) as { owner_user_id: string } | undefined;

    if (!existing) {
      res.status(404).json({ error: 'المشروع غير موجود.' });
      return;
    }

    if (existing.owner_user_id !== user.id && user.role !== 'admin') {
      res.status(403).json({ error: 'لا تملك صلاحية حذف هذا المشروع.' });
      return;
    }

    db.prepare('DELETE FROM projects_for_sale WHERE id = ?').run(id);
    res.json({ deleted: true, id });
  });

  return router;
}
