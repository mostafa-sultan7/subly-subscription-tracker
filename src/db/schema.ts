import type { SQLiteDatabase } from 'expo-sqlite';

import { runMigrations } from './migrate';

const migrations = [
  async (db: SQLiteDatabase) => {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS subscriptions (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        price INTEGER NOT NULL CHECK (price >= 0),
        currency TEXT NOT NULL,
        billing_frequency TEXT NOT NULL CHECK (billing_frequency IN ('weekly','monthly','quarterly','semiannual','annual')),
        start_date TEXT NOT NULL,
        next_payment_date TEXT NOT NULL,
        anchor_day INTEGER NOT NULL,
        category TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','cancelled')),
        reminder_enabled INTEGER NOT NULL DEFAULT 1,
        reminder_days_before INTEGER NOT NULL DEFAULT 2,
        notification_id TEXT,
        color TEXT NOT NULL,
        icon TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_sub_next ON subscriptions(next_payment_date);
    `);
  },
];

export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  await runMigrations(db, migrations);
}
