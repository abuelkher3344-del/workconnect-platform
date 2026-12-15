import crypto from 'node:crypto';
import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { buildAuthMiddleware } from '../middleware/auth.js';
import { sanitizeText } from '../services/validation.js';

export function createApplicationsRouter(db: DatabaseSync): Router {
  const router = Router();
  const { requireAuth, requireRole } = buildAuthMiddleware(db);

  // Worker submits an application to an opportunity
  router.post(
    '/opportunities/:id/apply',
    requireAuth,
    requireRole('worker'),
    (req, res) => {
      const worker = req.authUser!;
      const opportunityId = String(req.params.id);
      const note = sanitizeText((req.body as Record<string, unknown> | undefined)?.note ?? '');

      const opp = db
        .prepare("SELECT id, ref_code, title, owner_user_id, status FROM opportunities WHERE id = ?")
        .get(opportunityId) as
        | { id: string; ref_code: string; title: string; owner_user_id: string; status: string }
        | undefined;

      if (!opp || opp.status !== 'active') {
        res.status(404).json({ error: 'الفرصة المطلوبة غير متاحة حالياً.' });
        return;
      }

      if (opp.owner_user_id === worker.id) {
        res.status(400).json({ error: 'لا يمكنك التقديم على إعلان قمت بنشره بنفسك.' });
        return;
      }

      const duplicate = db
        .prepare('SELECT id FROM applications WHERE opportunity_id = ? AND worker_user_id = ?')
        .get(opportunityId, worker.id) as { id: string } | undefined;

      if (duplicate) {
        res.status(409).json({ error: 'لقد قمت بالتقديم على هذه الفرصة مسبقاً.' });
        return;
      }

      const appId = `app-${crypto.randomUUID()}`;
      const now = new Date().toISOString();

      db.prepare(`
        INSERT INTO applications (id, opportunity_id, worker_user_id, note, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, 'submitted', ?, ?)
      `).run(appId, opportunityId, worker.id, note, now, now);

      res.status(201).json({
        application: {
          id: appId,
          opportunityId,
          opportunityRefCode: opp.ref_code,
          opportunityTitle: opp.title,
          note,
          status: 'submitted',
          createdAt: now,
        },
      });
    }
  );

  // Worker views own submitted applications
  router.get('/applications/mine', requireAuth, requireRole('worker'), (req, res) => {
    const rows = db
      .prepare(`
        SELECT a.id, a.opportunity_id, a.note, a.status, a.created_at,
               o.ref_code, o.title, o.role_band, o.governorate, o.employer_or_worker_name
        FROM applications a
        JOIN opportunities o ON o.id = a.opportunity_id
        WHERE a.worker_user_id = ?
        ORDER BY a.created_at DESC
      `)
      .all(req.authUser!.id);

    res.json({
      items: rows.map((r) => ({
        id: r.id,
        opportunityId: r.opportunity_id,
        refCode: r.ref_code,
        title: r.title,
        roleBand: r.role_band,
        governorate: r.governorate,
        employerName: r.employer_or_worker_name,
        note: r.note,
        status: r.status,
        createdAt: r.created_at,
      })),
    });
  });

  // Employer (or Admin) views received worker applications WITHOUT exposing worker nationalId or full address
  router.get(
    '/applications/received',
    requireAuth,
    requireRole('employer', 'admin'),
    (req, res) => {
      const user = req.authUser!;
      const sql =
        user.role === 'admin'
          ? `SELECT a.id, a.opportunity_id, a.note, a.status, a.created_at,
                    o.ref_code, o.title, o.role_band,
                    u.serial_number AS worker_serial, u.full_name AS worker_name,
                    u.phone AS worker_phone, u.governorate AS worker_governorate,
                    u.sector_focus AS worker_sector
             FROM applications a
             JOIN opportunities o ON o.id = a.opportunity_id
             JOIN users u ON u.id = a.worker_user_id
             ORDER BY a.created_at DESC`
          : `SELECT a.id, a.opportunity_id, a.note, a.status, a.created_at,
                    o.ref_code, o.title, o.role_band,
                    u.serial_number AS worker_serial, u.full_name AS worker_name,
                    u.phone AS worker_phone, u.governorate AS worker_governorate,
                    u.sector_focus AS worker_sector
             FROM applications a
             JOIN opportunities o ON o.id = a.opportunity_id
             JOIN users u ON u.id = a.worker_user_id
             WHERE o.owner_user_id = ?
             ORDER BY a.created_at DESC`;

      const rows =
        user.role === 'admin' ? db.prepare(sql).all() : db.prepare(sql).all(user.id);

      res.json({
        items: rows.map((r) => ({
          id: r.id,
          opportunityId: r.opportunity_id,
          opportunityRefCode: r.ref_code,
          opportunityTitle: r.title,
          roleBand: r.role_band,
          workerSerial: Number(r.worker_serial),
          workerName: r.worker_name,
          workerPhone: r.worker_phone,
          workerGovernorate: r.worker_governorate,
          workerSector: r.worker_sector,
          note: r.note,
          status: r.status,
          createdAt: r.created_at,
        })),
      });
    }
  );

  // Employer updates application status (reviewed / accepted / rejected)
  router.patch(
    '/applications/:id/status',
    requireAuth,
    requireRole('employer', 'admin'),
    (req, res) => {
      const user = req.authUser!;
      const appId = String(req.params.id);
      const nextStatus = (req.body as Record<string, unknown> | undefined)?.status;

      if (nextStatus !== 'reviewed' && nextStatus !== 'accepted' && nextStatus !== 'rejected') {
        res.status(400).json({ error: 'حالة الطلب غير صالحة.' });
        return;
      }

      const row = db
        .prepare(`
          SELECT a.id, o.owner_user_id
          FROM applications a
          JOIN opportunities o ON o.id = a.opportunity_id
          WHERE a.id = ?
        `)
        .get(appId) as { id: string; owner_user_id: string } | undefined;

      if (!row) {
        res.status(404).json({ error: 'الطلب غير موجود.' });
        return;
      }

      if (user.role !== 'admin' && row.owner_user_id !== user.id) {
        res.status(403).json({ error: 'لا تملك صلاحية تحديث هذا الطلب.' });
        return;
      }

      db.prepare('UPDATE applications SET status = ?, updated_at = ? WHERE id = ?').run(
        nextStatus,
        new Date().toISOString(),
        appId
      );

      res.json({ id: appId, status: nextStatus });
    }
  );

  return router;
}
