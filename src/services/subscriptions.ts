import type { SQLiteDatabase } from 'expo-sqlite';

import { getSubscription, listSubscriptions, setNextPayment, setNotificationId } from '@/db/repositories';
import { reminderDay, rollForward } from '@/features/billing';
import { atTime, formatDate, parseTime, todayKey } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import { readJSON } from '@/lib/storage';
import { cancelNotification, ensureNotificationPermission, scheduleAt } from '@/services/notifications';
import type { Subscription } from '@/types/models';

export interface ReminderPrefs {
  enabled: boolean;
  time: string;
  defaultDays: number;
}

async function prefs(): Promise<ReminderPrefs> {
  return readJSON<ReminderPrefs>('reminders', { enabled: true, time: '09:00', defaultDays: 2 });
}

/**
 * (Re)schedules the renewal reminder for one subscription. Any previous
 * reminder is cancelled first, so this is safe to call after every change.
 * Returns 'denied' when the user has blocked notifications.
 */
export async function syncReminder(
  db: SQLiteDatabase,
  sub: Subscription,
  askPermission = false,
  override?: ReminderPrefs,
): Promise<'scheduled' | 'off' | 'denied' | 'past'> {
  await cancelNotification(sub.notificationId);
  const p = override ?? (await prefs());
  if (!p.enabled || !sub.reminderEnabled || sub.status !== 'active') {
    if (sub.notificationId) await setNotificationId(db, sub.id, null);
    return 'off';
  }
  const day = reminderDay(sub.nextPaymentDate, sub.reminderDaysBefore, todayKey());
  if (!day) {
    await setNotificationId(db, sub.id, null);
    return 'past';
  }
  if (askPermission) {
    const perm = await ensureNotificationPermission();
    if (perm !== 'granted') {
      await setNotificationId(db, sub.id, null);
      return 'denied';
    }
  }
  const t = parseTime(p.time) ?? { hours: 9, minutes: 0 };
  const when = atTime(day, t.hours, t.minutes);
  const daysLabel = sub.reminderDaysBefore === 0 ? 'today' : sub.reminderDaysBefore === 1 ? 'tomorrow' : `in ${sub.reminderDaysBefore} days`;
  const id = await scheduleAt(when, `${sub.name} renews ${daysLabel}`, `${formatMoney(sub.price, sub.currency)} on ${formatDate(sub.nextPaymentDate, 'long')}`, { subscriptionId: sub.id });
  await setNotificationId(db, sub.id, id);
  return id ? 'scheduled' : 'past';
}

/**
 * Advances payment dates that have passed (a renewal happened while the app
 * was closed) and refreshes their reminders. Called on launch and foreground.
 */
export async function refreshSubscriptions(db: SQLiteDatabase): Promise<void> {
  const today = todayKey();
  const subs = await listSubscriptions(db);
  for (const s of subs) {
    if (s.status !== 'active') continue;
    const next = rollForward(s.nextPaymentDate, s.billingFrequency, s.anchorDay, today);
    if (next !== s.nextPaymentDate || (s.reminderEnabled && !s.notificationId)) {
      if (next !== s.nextPaymentDate) await setNextPayment(db, s.id, next);
      const fresh = await getSubscription(db, s.id);
      if (fresh) await syncReminder(db, fresh);
    }
  }
}

export async function resyncAllReminders(db: SQLiteDatabase, override?: ReminderPrefs): Promise<void> {
  for (const s of await listSubscriptions(db)) await syncReminder(db, s, false, override);
}
