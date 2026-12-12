import type { SQLiteDatabase } from 'expo-sqlite';

import type { BillingFrequency, SubscriptionStatus } from '@/features/billing';
import { createId, nowISO } from '@/lib/id';
import type { Subscription } from '@/types/models';

interface Row {
  id: string;
  name: string;
  price: number;
  currency: string;
  billing_frequency: BillingFrequency;
  start_date: string;
  next_payment_date: string;
  anchor_day: number;
  category: string;
  status: SubscriptionStatus;
  reminder_enabled: number;
  reminder_days_before: number;
  notification_id: string | null;
  color: string;
  icon: string;
  notes: string;
  created_at: string;
}

const toSub = (r: Row): Subscription => ({
  id: r.id,
  name: r.name,
  price: r.price,
  currency: r.currency,
  billingFrequency: r.billing_frequency,
  startDate: r.start_date,
  nextPaymentDate: r.next_payment_date,
  anchorDay: r.anchor_day,
  category: r.category,
  status: r.status,
  isActive: r.status === 'active',
  reminderEnabled: r.reminder_enabled === 1,
  reminderDaysBefore: r.reminder_days_before,
  notificationId: r.notification_id,
  color: r.color,
  icon: r.icon,
  notes: r.notes,
  createdAt: r.created_at,
});

export async function listSubscriptions(db: SQLiteDatabase): Promise<Subscription[]> {
  const rows = await db.getAllAsync<Row>(
    "SELECT * FROM subscriptions ORDER BY CASE status WHEN 'active' THEN 0 WHEN 'paused' THEN 1 ELSE 2 END, next_payment_date, name COLLATE NOCASE",
  );
  return rows.map(toSub);
}

export async function getSubscription(db: SQLiteDatabase, id: string): Promise<Subscription | null> {
  const r = await db.getFirstAsync<Row>('SELECT * FROM subscriptions WHERE id = ?', id);
  return r ? toSub(r) : null;
}

export type SubscriptionInput = Omit<Subscription, 'id' | 'createdAt' | 'isActive' | 'notificationId' | 'anchorDay'> & { id?: string };

export async function saveSubscription(db: SQLiteDatabase, input: SubscriptionInput, anchorDay: number): Promise<string> {
  const vals = [
    input.name.trim(), input.price, input.currency, input.billingFrequency, input.startDate, input.nextPaymentDate, anchorDay,
    input.category, input.status, input.reminderEnabled ? 1 : 0, input.reminderDaysBefore, input.color, input.icon, input.notes.trim(),
  ] as const;
  if (input.id) {
    await db.runAsync(
      `UPDATE subscriptions SET name = ?, price = ?, currency = ?, billing_frequency = ?, start_date = ?, next_payment_date = ?, anchor_day = ?,
       category = ?, status = ?, reminder_enabled = ?, reminder_days_before = ?, color = ?, icon = ?, notes = ? WHERE id = ?`,
      ...vals, input.id,
    );
    return input.id;
  }
  const id = createId();
  await db.runAsync(
    `INSERT INTO subscriptions (name, price, currency, billing_frequency, start_date, next_payment_date, anchor_day, category, status,
     reminder_enabled, reminder_days_before, color, icon, notes, id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ...vals, id, nowISO(),
  );
  return id;
}

export async function setNextPayment(db: SQLiteDatabase, id: string, date: string): Promise<void> {
  await db.runAsync('UPDATE subscriptions SET next_payment_date = ? WHERE id = ?', date, id);
}

export async function setStatus(db: SQLiteDatabase, id: string, status: SubscriptionStatus): Promise<void> {
  await db.runAsync('UPDATE subscriptions SET status = ? WHERE id = ?', status, id);
}

export async function setNotificationId(db: SQLiteDatabase, id: string, notificationId: string | null): Promise<void> {
  await db.runAsync('UPDATE subscriptions SET notification_id = ? WHERE id = ?', notificationId, id);
}

export async function deleteSubscription(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM subscriptions WHERE id = ?', id);
}
