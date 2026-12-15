import crypto from 'node:crypto';
import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { buildAuthMiddleware } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/security.js';
import {
  decryptField,
  encryptField,
  hashLookupValue,
  hashPassword,
  maskNationalId,
  verifyPassword,
} from '../security/crypto.js';
import { signToken, type UserRole } from '../security/jwt.js';
import { getLatestUserSubscription } from '../services/subscriptionService.js';
import type { TelegramService } from '../services/telegramService.js';
import { normalizePhone, validateRegisterBody } from '../services/validation.js';

interface UserRow {
  id: string;
  serial_number: number;
  role: UserRole;
  status: 'active' | 'pending' | 'suspended';
  full_name: string;
  phone: string;
  national_id_hash: string;
  national_id_encrypted: string;
  governorate: string;
  residence_address_encrypted: string;
  sector_focus: string;
  password_hash: string;
  created_at: string;
  updated_at: string;
}

function buildOwnUserProfile(row: UserRow) {
  const nationalIdPlain = decryptField(row.national_id_encrypted);
  const residenceAddress = decryptField(row.residence_address_encrypted);
  return {
    id: row.id,
    serialNumber: Number(row.serial_number),
    serialLabel: `المستخدم #${row.serial_number}`,
    role: row.role,
    status: row.status,
    fullName: row.full_name,
    phone: row.phone,
    governorate: row.governorate,
    residenceAddress,
    nationalId: nationalIdPlain,
    nationalIdMasked: maskNationalId(nationalIdPlain),
    sectorFocus: row.sector_focus,
    createdAt: row.created_at,
  };
}

export function createAuthRouter(db: DatabaseSync, telegram: TelegramService): Router {
  const router = Router();
  const { requireAuth } = buildAuthMiddleware(db);

  const registerLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 15,
    message: 'تم تجاوز الحد المسموح لمحاولات إنشاء الحسابات مؤقتاً. حاول بعد قليل.',
  });

  const loginLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 25,
    message: 'تم تجاوز الحد المسموح لمحاولات تسجيل الدخول مؤقتاً. حاول بعد قليل.',
  });

  router.post('/register', registerLimiter, async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const validation = validateRegisterBody(body);

    if (!validation.valid) {
      res.status(400).json({
        error: 'يرجى التحقق من صحة البيانات المدخلة.',
        errors: validation.errors,
      });
      return;
    }

    const { cleaned } = validation;
    const nationalIdHash = hashLookupValue(cleaned.nationalId);

    const existingPhone = db
      .prepare('SELECT id FROM users WHERE phone = ?')
      .get(cleaned.phone) as { id: string } | undefined;
    if (existingPhone) {
      res.status(409).json({
        error: 'رقم الهاتف مسجل مسبقاً في المنصة. يمكنك تسجيل الدخول بدلاً من ذلك.',
        field: 'phone',
      });
      return;
    }

    const existingId = db
      .prepare('SELECT id FROM users WHERE national_id_hash = ?')
      .get(nationalIdHash) as { id: string } | undefined;
    if (existingId) {
      res.status(409).json({
        error: 'رقم البطاقة الوطنية / الهوية مسجل مسبقاً لحساب آخر.',
        field: 'nationalId',
      });
      return;
    }

    const userId = `usr-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const passwordHash = hashPassword(cleaned.password);
    const nationalIdEncrypted = encryptField(cleaned.nationalId);
    const addressEncrypted = encryptField(cleaned.residenceAddress);

    let assignedSerial = 1;
    let totalUsers = 1;

    try {
      db.exec('BEGIN IMMEDIATE');
      const maxRow = db
        .prepare('SELECT COALESCE(MAX(serial_number), 0) AS maxSerial, COUNT(*) AS cnt FROM users')
        .get() as { maxSerial: number; cnt: number };
      assignedSerial = Number(maxRow.maxSerial) + 1;
      totalUsers = Number(maxRow.cnt) + 1;

      db.prepare(`
        INSERT INTO users (
          id, serial_number, role, status, full_name, phone,
          national_id_hash, national_id_encrypted, governorate,
          residence_address_encrypted, sector_focus, password_hash,
          created_at, updated_at
        ) VALUES (?, ?, ?, 'active', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        userId,
        assignedSerial,
        cleaned.role,
        cleaned.fullName,
        cleaned.phone,
        nationalIdHash,
        nationalIdEncrypted,
        cleaned.governorate,
        addressEncrypted,
        cleaned.sectorFocus,
        passwordHash,
        now,
        now
      );
      db.exec('COMMIT');
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // Ignore rollback error if transaction wasn't active
      }
      const message = err instanceof Error ? err.message : '';
      if (message.includes('UNIQUE')) {
        res.status(409).json({
          error: 'رقم الهاتف أو البطاقة الوطنية مسجل مسبقاً.',
        });
        return;
      }
      res.status(500).json({ error: 'حدث خطأ أثناء حفظ الحساب في قاعدة البيانات.' });
      return;
    }

    const createdRow = db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(userId) as unknown as UserRow;

    const telegramResult = await telegram.notifyNewUser({
      serialNumber: assignedSerial,
      totalUsers,
      role: cleaned.role,
      fullName: cleaned.fullName,
      phone: cleaned.phone,
      governorate: cleaned.governorate,
      residenceAddress: cleaned.residenceAddress,
      nationalId: cleaned.nationalId,
      sectorFocus: cleaned.sectorFocus,
    });

    const token = signToken({
      sub: userId,
      role: cleaned.role,
      serialNumber: assignedSerial,
    });

    res.status(201).json({
      token,
      user: buildOwnUserProfile(createdRow),
      subscription: null,
      totalUsers,
      telegramNotification: telegramResult,
    });
  });

  router.post('/login', loginLimiter, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const phone = normalizePhone(body.phone);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!phone || !password) {
      res.status(400).json({ error: 'يرجى إدخال رقم الهاتف وكلمة السر.' });
      return;
    }

    const row = db
      .prepare('SELECT * FROM users WHERE phone = ?')
      .get(phone) as unknown as UserRow | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      res.status(401).json({ error: 'بيانات الدخول غير صحيحة. تحقق من الهاتف وكلمة السر.' });
      return;
    }

    if (row.status === 'suspended') {
      res.status(403).json({
        error: 'تم إيقاف هذا الحساب من قبل الإدارة. يرجى مراجعة الدعم.',
      });
      return;
    }

    const token = signToken({
      sub: row.id,
      role: row.role,
      serialNumber: Number(row.serial_number),
    });

    const subscription = getLatestUserSubscription(db, row.id);

    res.json({
      token,
      user: buildOwnUserProfile(row),
      subscription,
    });
  });

  router.get('/me', requireAuth, (req, res) => {
    const userId = req.authUser!.id;
    const row = db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(userId) as unknown as UserRow | undefined;

    if (!row) {
      res.status(404).json({ error: 'الحساب غير موجود.' });
      return;
    }

    const subscription = getLatestUserSubscription(db, row.id);
    res.json({
      user: buildOwnUserProfile(row),
      subscription,
    });
  });

  return router;
}
