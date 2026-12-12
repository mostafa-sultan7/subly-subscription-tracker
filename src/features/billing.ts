import { addDays, addMonths, diffDays, parts, type DateKey } from '@/lib/date';

export type BillingFrequency = 'weekly' | 'monthly' | 'quarterly' | 'semiannual' | 'annual';
export type SubscriptionStatus = 'active' | 'paused' | 'cancelled';

export const FREQUENCIES: readonly { value: BillingFrequency; label: string; short: string }[] = [
  { value: 'weekly', label: 'Weekly', short: '/wk' },
  { value: 'monthly', label: 'Monthly', short: '/mo' },
  { value: 'quarterly', label: 'Quarterly', short: '/qtr' },
  { value: 'semiannual', label: 'Semi-annually', short: '/6mo' },
  { value: 'annual', label: 'Annually', short: '/yr' },
];

/** Payments per year for each frequency. */
export const PER_YEAR: Record<BillingFrequency, number> = { weekly: 52, monthly: 12, quarterly: 4, semiannual: 2, annual: 1 };
const MONTHS: Record<Exclude<BillingFrequency, 'weekly'>, number> = { monthly: 1, quarterly: 3, semiannual: 6, annual: 12 };

/** Cost per year in minor units (exact: price × payments per year). */
export function yearlyCost(price: number, f: BillingFrequency): number {
  return price * PER_YEAR[f];
}

/** Average cost per month in minor units, rounded to the nearest unit. Weekly uses 52 weeks / 12 months. */
export function monthlyCost(price: number, f: BillingFrequency): number {
  return Math.round(yearlyCost(price, f) / 12);
}

/** The payment after `date`, keeping the original day-of-month (Jan 31 → Feb 28 → Mar 31). */
export function nextBillingDate(date: DateKey, f: BillingFrequency, anchorDay: number): DateKey {
  if (f === 'weekly') return addDays(date, 7);
  return addMonths(date, MONTHS[f], anchorDay);
}

/**
 * Moves a payment date forward until it is today or later. Used when the app
 * opens after a renewal has passed. Returns the original date if no change.
 */
export function rollForward(nextPayment: DateKey, f: BillingFrequency, anchorDay: number, today: DateKey): DateKey {
  let d = nextPayment;
  let guard = 0;
  while (d < today && guard++ < 2000) d = nextBillingDate(d, f, anchorDay);
  return d;
}

/** All payment dates of a subscription within [from, to]. */
export function occurrencesInRange(nextPayment: DateKey, f: BillingFrequency, anchorDay: number, from: DateKey, to: DateKey): DateKey[] {
  const out: DateKey[] = [];
  let d = nextPayment;
  let guard = 0;
  while (d < from && guard++ < 2000) d = nextBillingDate(d, f, anchorDay);
  while (d <= to && guard++ < 4000) {
    out.push(d);
    d = nextBillingDate(d, f, anchorDay);
  }
  return out;
}

/** Day on which a reminder should fire, or null when it would already be in the past. */
export function reminderDay(nextPayment: DateKey, daysBefore: number, today: DateKey): DateKey | null {
  const d = addDays(nextPayment, -Math.max(0, daysBefore));
  return d < today ? null : d;
}

export function daysUntil(date: DateKey, today: DateKey): number {
  return diffDays(today, date);
}

export function anchorOf(date: DateKey): number {
  return parts(date).day;
}

export interface SubLike {
  price: number;
  currency: string;
  billingFrequency: BillingFrequency;
  status: SubscriptionStatus;
  category: string;
}

/** Totals for active subscriptions, grouped by currency (no conversion). */
export function totalsByCurrency(subs: readonly SubLike[]): Map<string, { monthly: number; yearly: number; count: number }> {
  const out = new Map<string, { monthly: number; yearly: number; count: number }>();
  for (const s of subs) {
    if (s.status !== 'active') continue;
    const t = out.get(s.currency) ?? { monthly: 0, yearly: 0, count: 0 };
    t.yearly += yearlyCost(s.price, s.billingFrequency);
    t.count += 1;
    out.set(s.currency, t);
  }
  for (const t of out.values()) t.monthly = Math.round(t.yearly / 12);
  return out;
}

/** Monthly-equivalent spend per category for one currency, largest first. */
export function monthlyByCategory(subs: readonly SubLike[], currency: string): { category: string; monthly: number }[] {
  const map = new Map<string, number>();
  for (const s of subs) {
    if (s.status !== 'active' || s.currency !== currency) continue;
    map.set(s.category, (map.get(s.category) ?? 0) + yearlyCost(s.price, s.billingFrequency));
  }
  return [...map.entries()].map(([category, y]) => ({ category, monthly: Math.round(y / 12) })).sort((a, b) => b.monthly - a.monthly);
}
