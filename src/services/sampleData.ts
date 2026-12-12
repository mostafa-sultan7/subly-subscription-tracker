import type { SQLiteDatabase } from 'expo-sqlite';

import { getSubscription, saveSubscription } from '@/db/repositories';
import { anchorOf, type BillingFrequency } from '@/features/billing';
import { addDays, addMonths, todayKey } from '@/lib/date';
import { getCurrency } from '@/lib/money';

import { syncReminder } from './subscriptions';

export async function loadSamples(db: SQLiteDatabase, currency: string): Promise<void> {
  const scale = 10 ** getCurrency(currency).decimals;
  const t = todayKey();
  const items: [string, number, BillingFrequency, string, string, string, number][] = [
    ['Netflix', 15.49, 'monthly', 'Streaming', 'film', '#E50914', 3],
    ['Spotify', 10.99, 'monthly', 'Music', 'musical-notes', '#1DB954', 9],
    ['YouTube Premium', 13.99, 'monthly', 'Streaming', 'logo-youtube', '#FF0000', 17],
    ['Home internet', 49.0, 'monthly', 'Internet & Phone', 'wifi', '#0EA5E9', 1],
    ['City Gym', 35.0, 'monthly', 'Fitness', 'barbell', '#F97316', 12],
    ['Cloud storage 2TB', 99.99, 'annual', 'Cloud storage', 'cloud', '#6366F1', 140],
    ['Design tool', 54.0, 'quarterly', 'Software', 'brush', '#A855F7', 40],
  ];
  for (const [name, major, f, category, icon, color, inDays] of items) {
    const next = addDays(t, inDays);
    const id = await saveSubscription(
      db,
      {
        name, price: Math.round(major * scale), currency, billingFrequency: f,
        startDate: f === 'annual' ? addMonths(next, -12) : addMonths(next, -1), nextPaymentDate: next,
        category, status: 'active', reminderEnabled: true, reminderDaysBefore: 2, color, icon, notes: '',
      },
      anchorOf(next),
    );
    const s = await getSubscription(db, id);
    if (s) await syncReminder(db, s);
  }
}
