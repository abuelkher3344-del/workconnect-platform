import type { DatabaseSync } from 'node:sqlite';

export function initializeSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      serial_number INTEGER NOT NULL UNIQUE,
      role TEXT NOT NULL CHECK (role IN ('worker', 'employer', 'admin')),
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending', 'suspended')),
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      national_id_hash TEXT NOT NULL UNIQUE,
      national_id_encrypted TEXT NOT NULL,
      governorate TEXT NOT NULL,
      residence_address_encrypted TEXT NOT NULL,
      sector_focus TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
    CREATE INDEX IF NOT EXISTS idx_users_serial ON users(serial_number);

    CREATE TABLE IF NOT EXISTS opportunities (
      id TEXT PRIMARY KEY,
      ref_code TEXT NOT NULL UNIQUE,
      owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      role_band TEXT NOT NULL,
      sector TEXT NOT NULL,
      intent TEXT NOT NULL CHECK (intent IN ('hiring', 'seeking_work')),
      shift_type TEXT NOT NULL CHECK (shift_type IN ('single_shift', 'double_shift', 'flexible')),
      shift_hours TEXT NOT NULL,
      salary_min INTEGER NOT NULL,
      salary_max INTEGER NOT NULL,
      currency TEXT NOT NULL,
      governorate TEXT NOT NULL,
      district TEXT NOT NULL,
      employer_or_worker_name TEXT NOT NULL,
      summary TEXT NOT NULL,
      requirements_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'rejected')),
      verified INTEGER NOT NULL DEFAULT 0,
      featured INTEGER NOT NULL DEFAULT 0,
      posted_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_opportunities_status ON opportunities(status);
    CREATE INDEX IF NOT EXISTS idx_opportunities_sector ON opportunities(sector);

    CREATE TABLE IF NOT EXISTS applications (
      id TEXT PRIMARY KEY,
      opportunity_id TEXT NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
      worker_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      note TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'reviewed', 'accepted', 'rejected')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(opportunity_id, worker_user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_applications_worker ON applications(worker_user_id);
    CREATE INDEX IF NOT EXISTS idx_applications_opp ON applications(opportunity_id);

    CREATE TABLE IF NOT EXISTS projects_for_sale (
      id TEXT PRIMARY KEY,
      ref_code TEXT NOT NULL UNIQUE,
      owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      sector TEXT NOT NULL,
      asking_price INTEGER NOT NULL,
      currency TEXT NOT NULL,
      monthly_revenue_estimate TEXT NOT NULL,
      governorate TEXT NOT NULL,
      district TEXT NOT NULL,
      area_sqm INTEGER NOT NULL,
      staff_capacity INTEGER NOT NULL,
      shift_operation TEXT NOT NULL CHECK (shift_operation IN ('single_shift', 'double_shift', 'flexible')),
      owner_name TEXT NOT NULL,
      summary TEXT NOT NULL,
      included_assets_json TEXT NOT NULL,
      listing_status TEXT NOT NULL DEFAULT 'negotiable' CHECK (listing_status IN ('available', 'negotiable')),
      moderation_status TEXT NOT NULL DEFAULT 'active' CHECK (moderation_status IN ('active', 'paused', 'rejected')),
      posted_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_projects_moderation ON projects_for_sale(moderation_status);

    CREATE TABLE IF NOT EXISTS payment_methods_bound (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      country_code TEXT NOT NULL,
      provider_code TEXT NOT NULL,
      method_label TEXT NOT NULL,
      account_reference_masked TEXT NOT NULL,
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_payment_methods_user ON payment_methods_bound(user_id);

    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      plan_id TEXT NOT NULL,
      country_code TEXT NOT NULL,
      currency TEXT NOT NULL,
      amount INTEGER NOT NULL,
      provider_code TEXT NOT NULL,
      payment_method_id TEXT REFERENCES payment_methods_bound(id) ON DELETE SET NULL,
      payment_reference TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('active', 'pending_review', 'expired', 'grace_period', 'rejected')),
      started_at TEXT,
      renews_at TEXT,
      grace_until TEXT,
      verified_by_admin_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      admin_note TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id);
    CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);

    CREATE TABLE IF NOT EXISTS telegram_logs (
      id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      message_preview TEXT NOT NULL,
      delivery_status TEXT NOT NULL CHECK (delivery_status IN ('sent', 'dry_run', 'failed')),
      error_detail TEXT,
      created_at TEXT NOT NULL
    );
  `);
}
