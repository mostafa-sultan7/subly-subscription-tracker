import {
  monthlyByCategory,
  monthlyCost,
  nextBillingDate,
  occurrencesInRange,
  reminderDay,
  rollForward,
  totalsByCurrency,
  yearlyCost,
} from '../billing';

describe('cost equivalents', () => {
  it('converts every frequency to monthly and yearly', () => {
    expect(yearlyCost(999, 'monthly')).toBe(11988);
    expect(monthlyCost(999, 'monthly')).toBe(999);
    expect(yearlyCost(500, 'weekly')).toBe(26000);
    expect(monthlyCost(500, 'weekly')).toBe(2167); // 500 × 52 / 12 = 2166.67
    expect(monthlyCost(3000, 'quarterly')).toBe(1000);
    expect(monthlyCost(6000, 'semiannual')).toBe(1000);
    expect(monthlyCost(11999, 'annual')).toBe(1000); // 999.92
    expect(yearlyCost(11999, 'annual')).toBe(11999);
  });
});

describe('billing dates', () => {
  it('advances by frequency and keeps month-end anchors', () => {
    expect(nextBillingDate('2025-01-31', 'monthly', 31)).toBe('2025-02-28');
    expect(nextBillingDate('2025-02-28', 'monthly', 31)).toBe('2025-03-31');
    expect(nextBillingDate('2025-11-30', 'quarterly', 30)).toBe('2026-02-28');
    expect(nextBillingDate('2024-02-29', 'annual', 29)).toBe('2025-02-28');
    expect(nextBillingDate('2025-06-01', 'weekly', 1)).toBe('2025-06-08');
    expect(nextBillingDate('2025-06-15', 'semiannual', 15)).toBe('2025-12-15');
  });

  it('rolls past renewals forward to today or later', () => {
    expect(rollForward('2025-01-15', 'monthly', 15, '2025-04-10')).toBe('2025-04-15');
    expect(rollForward('2025-04-10', 'monthly', 10, '2025-04-10')).toBe('2025-04-10');
    expect(rollForward('2025-05-01', 'monthly', 1, '2025-04-10')).toBe('2025-05-01');
  });

  it('lists occurrences in a range', () => {
    expect(occurrencesInRange('2025-06-03', 'weekly', 3, '2025-06-01', '2025-06-30')).toEqual(['2025-06-03', '2025-06-10', '2025-06-17', '2025-06-24']);
    expect(occurrencesInRange('2025-01-31', 'monthly', 31, '2025-02-01', '2025-03-31')).toEqual(['2025-02-28', '2025-03-31']);
    expect(occurrencesInRange('2025-12-01', 'annual', 1, '2025-01-01', '2025-06-30')).toEqual([]);
  });

  it('computes reminder days and skips past ones', () => {
    expect(reminderDay('2025-06-10', 3, '2025-06-01')).toBe('2025-06-07');
    expect(reminderDay('2025-06-10', 3, '2025-06-08')).toBeNull();
    expect(reminderDay('2025-06-10', 0, '2025-06-10')).toBe('2025-06-10');
  });
});

describe('totals', () => {
  const subs = [
    { price: 1599, currency: 'USD', billingFrequency: 'monthly' as const, status: 'active' as const, category: 'Streaming' },
    { price: 999, currency: 'USD', billingFrequency: 'monthly' as const, status: 'paused' as const, category: 'Music' },
    { price: 12000, currency: 'USD', billingFrequency: 'annual' as const, status: 'active' as const, category: 'Software' },
    { price: 3000, currency: 'EUR', billingFrequency: 'quarterly' as const, status: 'active' as const, category: 'Fitness' },
    { price: 500, currency: 'USD', billingFrequency: 'weekly' as const, status: 'cancelled' as const, category: 'News' },
  ];
  it('ignores paused and cancelled subscriptions and keeps currencies apart', () => {
    const t = totalsByCurrency(subs);
    expect(t.get('USD')).toEqual({ yearly: 1599 * 12 + 12000, monthly: Math.round((1599 * 12 + 12000) / 12), count: 2 });
    expect(t.get('EUR')).toEqual({ yearly: 12000, monthly: 1000, count: 1 });
  });
  it('ranks categories by monthly cost', () => {
    expect(monthlyByCategory(subs, 'USD')).toEqual([
      { category: 'Streaming', monthly: 1599 },
      { category: 'Software', monthly: 1000 },
    ]);
  });
});
