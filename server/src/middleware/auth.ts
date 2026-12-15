import type { NextFunction, Request, Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { verifyToken, type UserRole } from '../security/jwt.js';

export interface AuthenticatedUser {
  id: string;
  serialNumber: number;
  role: UserRole;
  status: 'active' | 'pending' | 'suspended';
  fullName: string;
  phone: string;
  governorate: string;
  sectorFocus: string;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUser;
    }
  }
}

export function buildAuthMiddleware(db: DatabaseSync) {
  function extractToken(req: Request): string | null {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) return null;
    return header.slice(7).trim();
  }

  function loadUser(userId: string): AuthenticatedUser | null {
    const row = db
      .prepare(
        `SELECT id, serial_number, role, status, full_name, phone, governorate, sector_focus
         FROM users WHERE id = ?`
      )
      .get(userId) as
      | {
          id: string;
          serial_number: number;
          role: UserRole;
          status: 'active' | 'pending' | 'suspended';
          full_name: string;
          phone: string;
          governorate: string;
          sector_focus: string;
        }
      | undefined;

    if (!row) return null;
    return {
      id: row.id,
      serialNumber: Number(row.serial_number),
      role: row.role,
      status: row.status,
      fullName: row.full_name,
      phone: row.phone,
      governorate: row.governorate,
      sectorFocus: row.sector_focus,
    };
  }

  const requireAuth = (req: Request, res: Response, next: NextFunction): void => {
    const token = extractToken(req);
    if (!token) {
      res.status(401).json({ error: 'يجب تسجيل الدخول للوصول إلى هذا المسار.' });
      return;
    }

    const payload = verifyToken(token);
    if (!payload) {
      res.status(401).json({ error: 'انتهت صلاحية الجلسة أو رمز التحقق غير صالح.' });
      return;
    }

    const user = loadUser(payload.sub);
    if (!user) {
      res.status(401).json({ error: 'الحساب غير موجود.' });
      return;
    }

    if (user.status === 'suspended') {
      res.status(403).json({
        error: 'تم إيقاف هذا الحساب مؤقتاً من قبل الإدارة. يرجى التواصل مع الدعم.',
      });
      return;
    }

    req.authUser = user;
    next();
  };

  const requireRole = (...allowedRoles: UserRole[]) => {
    return (req: Request, res: Response, next: NextFunction): void => {
      if (!req.authUser) {
        res.status(401).json({ error: 'يجب تسجيل الدخول أولاً.' });
        return;
      }
      if (!allowedRoles.includes(req.authUser.role)) {
        res.status(403).json({
          error: 'ليس لديك الصلاحية اللازمة لتنفيذ هذا الإجراء.',
        });
        return;
      }
      next();
    };
  };

  return { requireAuth, requireRole };
}
