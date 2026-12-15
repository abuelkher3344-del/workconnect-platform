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

interface OpportunityRow {
  id: string;
  ref_code: string;
  owner_user_id: string;
  title: string;
  role_band: string;
  sector: string;
  intent: 'hiring' | 'seeking_work';
  shift_type: 'single_shift' | 'double_shift' | 'flexible';
  shift_hours: string;
  salary_min: number;
  salary_max: number;
  currency: string;
  governorate: string;
  district: string;
  employer_or_worker_name: string;
  summary: string;
  requirements_json: string;
  status: 'active' | 'paused' | 'rejected';
  verified: number;
  featured: number;
  posted_at: string;
}

function mapOpportunity(row: OpportunityRow, includeOwner = false) {
  let requirements: string[] = [];
  try {
    requirements = JSON.parse(row.requirements_json) as string[];
  } catch {
    requirements = [];
  }

  return {
    id: row.id,
    refCode: row.ref_code,
    ...(includeOwner ? { ownerUserId: row.owner_user_id } : {}),
    title: row.title,
    roleBand: row.role_band,
    sector: row.sector,
    intent: row.intent,
    shiftType: row.shift_type,
    shiftHours: row.shift_hours,
    salaryMin: Number(row.salary_min),
    salaryMax: Number(row.salary_max),
    currency: row.currency,
    governorate: row.governorate,
    district: row.district,
    employerOrWorkerName: row.employer_or_worker_name,
    summary: row.summary,
    requirements,
    status: row.status,
    verified: Boolean(row.verified),
    featured: Boolean(row.featured),
    postedAt: row.posted_at,
  };
}

export function createOpportunitiesRouter(
  db: DatabaseSync,
  telegram: TelegramService
): Router {
  const router = Router();
  const { requireAuth } = buildAuthMiddleware(db);

  // Public feed: active opportunities only, zero sensitive user PII
  router.get('/', (req, res) => {
    const sector = typeof req.query.sector === 'string' ? req.query.sector : '';
    const shiftType = typeof req.query.shiftType === 'string' ? req.query.shiftType : '';
    const intent = typeof req.query.intent === 'string' ? req.query.intent : '';
    const governorate = typeof req.query.governorate === 'string' ? req.query.governorate : '';

    const conditions = ["status = 'active'"];
    const params: string[] = [];

    if (sector && sector !== 'all') {
      conditions.push('sector = ?');
      params.push(sector);
    }
    if (shiftType && shiftType !== 'all') {
      conditions.push('shift_type = ?');
      params.push(shiftType);
    }
    if (intent && intent !== 'all') {
      conditions.push('intent = ?');
      params.push(intent);
    }
    if (governorate && governorate !== 'all') {
      conditions.push('governorate = ?');
      params.push(governorate);
    }

    const sql = `SELECT * FROM opportunities WHERE ${conditions.join(' AND ')} ORDER BY posted_at DESC`;
    const rows = db.prepare(sql).all(...params) as unknown as OpportunityRow[];

    res.json({
      items: rows.map((r) => mapOpportunity(r, false)),
    });
  });

  // Authenticated user's own listings
  router.get('/mine', requireAuth, (req, res) => {
    const rows = db
      .prepare('SELECT * FROM opportunities WHERE owner_user_id = ? ORDER BY posted_at DESC')
      .all(req.authUser!.id) as unknown as OpportunityRow[];

    res.json({ items: rows.map((r) => mapOpportunity(r, true)) });
  });

  // Create opportunity (Employer posts hiring; Worker posts seeking_work)
  router.post('/', requireAuth, async (req, res) => {
    const user = req.authUser!;
    const body = (req.body ?? {}) as Record<string, unknown>;

    const title = sanitizeText(body.title);
    const roleBand = sanitizeText(body.roleBand);
    const sector = sanitizeText(body.sector);
    const shiftType = sanitizeText(body.shiftType);
    const shiftHours = sanitizeText(body.shiftHours);
    const salaryMin = Number(body.salaryMin) || 0;
    const salaryMax = Number(body.salaryMax) || salaryMin;
    const currency = sanitizeText(body.currency) || 'IQD';
    const governorate = sanitizeText(body.governorate) || user.governorate;
    const district = sanitizeText(body.district);
    const employerOrWorkerName = sanitizeText(body.employerOrWorkerName) || user.fullName;
    const summary = sanitizeText(body.summary);
    const reqsInput = Array.isArray(body.requirements)
      ? body.requirements.map((r) => sanitizeText(r)).filter(Boolean)
      : [];

    // Role enforcement for intent
    let intent: 'hiring' | 'seeking_work' =
      body.intent === 'seeking_work' ? 'seeking_work' : 'hiring';
    if (user.role === 'worker') {
      intent = 'seeking_work';
    } else if (user.role === 'employer' && body.intent !== 'seeking_work') {
      intent = 'hiring';
    }

    const errors: Record<string, string> = {};
    if (title.length < 6) errors.title = 'عنوان الإعلان قصير جداً.';
    if (roleBand.length < 3) errors.roleBand = 'يرجى تحديد البند أو التخصص الوظيفي.';
    if (!ALLOWED_SECTORS.has(sector)) errors.sector = 'القطاع غير صالح.';
    if (!ALLOWED_SHIFTS.has(shiftType)) errors.shiftType = 'نظام الشفت غير صالح.';
    if (shiftHours.length < 3) errors.shiftHours = 'يرجى إدخال ساعات العمل.';
    if (salaryMin <= 0) errors.salaryMin = 'يرجى إدخال الراتب المتوقع.';
    if (salaryMax < salaryMin) errors.salaryMax = 'الحد الأعلى يجب أن يساوي أو يفوق الحد الأدنى.';
    if (!ALLOWED_CURRENCIES.has(currency)) errors.currency = 'العملة غير مدعومة.';
    if (district.length < 2) errors.district = 'يرجى تحديد المنطقة.';
    if (summary.length < 12) errors.summary = 'أضف وصفاً لا يقل عن 12 حرفاً.';

    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: 'تحقق من حقول الإعلان المطلوبة.', errors });
      return;
    }

    const id = `opp-${crypto.randomUUID()}`;
    const refCode = `WC-JOB-${Math.floor(1100 + Math.random() * 8800)}`;
    const now = new Date().toISOString();
    const requirements =
      reqsInput.length > 0 ? reqsInput : ['الالتزام بالمواعيد وسلامة بيئة العمل'];

    db.prepare(`
      INSERT INTO opportunities (
        id, ref_code, owner_user_id, title, role_band, sector, intent,
        shift_type, shift_hours, salary_min, salary_max, currency,
        governorate, district, employer_or_worker_name, summary,
        requirements_json, status, verified, featured, posted_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, 0, ?, ?)
    `).run(
      id,
      refCode,
      user.id,
      title,
      roleBand,
      sector,
      intent,
      shiftType,
      shiftHours,
      salaryMin,
      salaryMax,
      currency,
      governorate,
      district,
      employerOrWorkerName,
      summary,
      JSON.stringify(requirements),
      user.role === 'admin' ? 1 : 0,
      now,
      now
    );

    const created = db
      .prepare('SELECT * FROM opportunities WHERE id = ?')
      .get(id) as unknown as OpportunityRow;

    const telegramNotification = await telegram.notifyNewJob({
      refCode,
      title,
      roleBand,
      sector,
      shiftType,
      governorate,
      publisherSerial: user.serialNumber,
      publisherName: user.fullName,
    });

    res.status(201).json({
      item: mapOpportunity(created, true),
      telegramNotification,
    });
  });

  // Update status (pause / active) by owner or admin
  router.patch('/:id', requireAuth, (req, res) => {
    const user = req.authUser!;
    const id = String(req.params.id);
    const existing = db
      .prepare('SELECT * FROM opportunities WHERE id = ?')
      .get(id) as unknown as OpportunityRow | undefined;

    if (!existing) {
      res.status(404).json({ error: 'الإعلان غير موجود.' });
      return;
    }

    if (existing.owner_user_id !== user.id && user.role !== 'admin') {
      res.status(403).json({ error: 'لا تملك صلاحية تعديل هذا الإعلان.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const nextStatus =
      body.status === 'paused' || body.status === 'active' ? body.status : existing.status;

    db.prepare('UPDATE opportunities SET status = ?, updated_at = ? WHERE id = ?').run(
      nextStatus,
      new Date().toISOString(),
      id
    );

    const updated = db
      .prepare('SELECT * FROM opportunities WHERE id = ?')
      .get(id) as unknown as OpportunityRow;
    res.json({ item: mapOpportunity(updated, true) });
  });

  router.delete('/:id', requireAuth, (req, res) => {
    const user = req.authUser!;
    const id = String(req.params.id);
    const existing = db
      .prepare('SELECT owner_user_id FROM opportunities WHERE id = ?')
      .get(id) as { owner_user_id: string } | undefined;

    if (!existing) {
      res.status(404).json({ error: 'الإعلان غير موجود.' });
      return;
    }

    if (existing.owner_user_id !== user.id && user.role !== 'admin') {
      res.status(403).json({ error: 'لا تملك صلاحية حذف هذا الإعلان.' });
      return;
    }

    db.prepare('DELETE FROM opportunities WHERE id = ?').run(id);
    res.json({ deleted: true, id });
  });

  return router;
}
