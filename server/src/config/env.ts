import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '..', '..');

dotenv.config({ path: path.join(serverRoot, '.env') });

function toBool(val: string | undefined, fallback: boolean): boolean {
  if (val === undefined || val === '') return fallback;
  return val.toLowerCase() === 'true' || val === '1';
}

export const env = {
  serverRoot,
  port: Number.parseInt(process.env.PORT ?? '4000', 10) || 4000,
  nodeEnv: process.env.NODE_ENV ?? 'development',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  databasePath: path.resolve(
    serverRoot,
    process.env.DATABASE_PATH ?? './data/workconnect.db'
  ),
  jwtSecret:
    process.env.JWT_SECRET ?? 'dev-only-jwt-secret-change-in-production-32chars',
  dataEncryptionKey:
    process.env.DATA_ENCRYPTION_KEY ?? 'dev-only-aes-key-change-in-prod-32c',
  telegramBotToken: (process.env.TELEGRAM_BOT_TOKEN ?? '').trim(),
  telegramAdminChatId: (process.env.TELEGRAM_ADMIN_CHAT_ID ?? '').trim(),
  telegramNotifyOnJob: toBool(process.env.TELEGRAM_NOTIFY_ON_JOB, true),
  telegramNotifyOnProject: toBool(process.env.TELEGRAM_NOTIFY_ON_PROJECT, true),
  telegramNotifyOnSubscription: toBool(process.env.TELEGRAM_NOTIFY_ON_SUBSCRIPTION, true),
  adminFullName: process.env.ADMIN_FULL_NAME ?? 'مدير منصة وصلة عمل',
  adminPhone: process.env.ADMIN_PHONE ?? '07700000000',
  adminPassword: process.env.ADMIN_PASSWORD ?? 'Admin@12345',
  paymentWebhookSecret:
    process.env.PAYMENT_WEBHOOK_SECRET ?? 'dev-payment-webhook-secret-change-me',
};
