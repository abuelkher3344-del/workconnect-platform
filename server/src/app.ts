import cors from 'cors';
import express, { type Express } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { env } from './config/env.js';
import { createDatabase } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { securityHeadersMiddleware } from './middleware/security.js';
import { createAdminRouter } from './routes/admin.routes.js';
import { createApplicationsRouter } from './routes/applications.routes.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createOpportunitiesRouter } from './routes/opportunities.routes.js';
import { createPaymentsRouter } from './routes/payments.routes.js';
import { createProjectsRouter } from './routes/projects.routes.js';
import { TelegramService } from './services/telegramService.js';

export function buildServerApp(options?: { dbPath?: string }): {
  app: Express;
  db: DatabaseSync;
  telegram: TelegramService;
} {
  const db = createDatabase(options?.dbPath ?? env.databasePath);
  seedDatabase(db);

  const telegram = new TelegramService(db);
  const app = express();

  const allowedOrigins = env.corsOrigin
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  app.use(securityHeadersMiddleware);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        const isLocalDevOrigin =
          env.nodeEnv !== 'production' &&
          (origin.startsWith('http://localhost:') ||
            origin.startsWith('http://127.0.0.1:') ||
            origin === 'capacitor://localhost' ||
            origin === 'https://localhost');

        if (isLocalDevOrigin) {
          callback(null, true);
          return;
        }
        callback(new Error('Not allowed by CORS policy'));
      },
      credentials: true,
    })
  );

  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        (req as express.Request).rawBody = buf.toString('utf8');
      },
    })
  );

  app.get('/api/health', (_req, res) => {
    const userCount = (db.prepare('SELECT COUNT(*) AS c FROM users').get() as { c: number }).c;
    res.json({
      ok: true,
      service: 'workconnect-server',
      telegramConfigured: Boolean(env.telegramBotToken && env.telegramAdminChatId),
      usersCount: Number(userCount),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', createAuthRouter(db, telegram));
  app.use('/api/opportunities', createOpportunitiesRouter(db, telegram));
  app.use('/api', createApplicationsRouter(db));
  app.use('/api/projects', createProjectsRouter(db, telegram));
  app.use('/api', createPaymentsRouter(db, telegram));
  app.use('/api/admin', createAdminRouter(db, telegram));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'المسار المطلوب غير موجود.' });
  });

  app.use(
    (
      err: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      if (err.message === 'Not allowed by CORS policy') {
        res.status(403).json({ error: 'المصدر غير مسموح به (CORS).' });
        return;
      }
      console.error('[Server Error]', err);
      res.status(500).json({ error: 'حدث خطأ غير متوقع في الخادم.' });
    }
  );

  return { app, db, telegram };
}
