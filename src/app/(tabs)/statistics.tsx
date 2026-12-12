import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';

import { AppText, BarChart, Card, DonutChart, EmptyState, Legend, LoadingView, ProgressBar, Row, Screen, SectionHeader, StatCard } from '@/components/ui';
import { listSubscriptions } from '@/db/repositories';
import { FREQUENCIES, monthlyByCategory, monthlyCost, occurrencesInRange, totalsByCurrency, yearlyCost } from '@/features/billing';
import { useFocusData } from '@/hooks/useAsync';
import { useMainCurrency } from '@/hooks/useSettings';
import { addMonths, endOfMonth, MONTH_SHORT, startOfMonth, todayKey } from '@/lib/date';
import { formatMoney, formatPercent } from '@/lib/money';
import { useTheme } from '@/theme/ThemeProvider';
import { SWATCHES } from '@/theme/tokens';

export default function Statistics() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [main] = useMainCurrency();
  const { data, loading } = useFocusData(() => listSubscriptions(db), [db]);
  if (loading || !data) return <LoadingView />;

  const active = data.filter((s) => s.status === 'active' && s.currency === main);
  if (!data.some((s) => s.status === 'active')) {
    return (
      <Screen>
        <EmptyState icon="pie-chart-outline" title="No active subscriptions" message="Statistics appear once you add a subscription." />
      </Screen>
    );
  }

  const totals = totalsByCurrency(data).get(main) ?? { monthly: 0, yearly: 0, count: 0 };
  const cats = monthlyByCategory(data, main);
  const slices = cats.map((c, i) => ({ label: c.category, value: c.monthly, color: SWATCHES[(i * 4 + 10) % SWATCHES.length]! }));
  const ranked = [...active].sort((a, b) => yearlyCost(b.price, b.billingFrequency) - yearlyCost(a.price, a.billingFrequency));
  const maxYear = Math.max(1, ...ranked.map((s) => yearlyCost(s.price, s.billingFrequency)));
  const start = startOfMonth(todayKey());
  const projection = Array.from({ length: 12 }, (_, i) => {
    const from = addMonths(start, i);
    const to = endOfMonth(from);
    const value = active.reduce((sum, s) => sum + occurrencesInRange(s.nextPaymentDate, s.billingFrequency, s.anchorDay, from, to).length * s.price, 0);
    return { label: MONTH_SHORT[Number(from.slice(5, 7)) - 1]!.slice(0, 1), value };
  });
  const freqCounts = FREQUENCIES.map((f) => ({ ...f, count: active.filter((s) => s.billingFrequency === f.value).length })).filter((f) => f.count);

  return (
    <Screen>
      <Row>
        <StatCard label="Monthly" value={formatMoney(totals.monthly, main, { compact: true })} icon="calendar-outline" />
        <StatCard label="Yearly" value={formatMoney(totals.yearly, main, { compact: true })} icon="calendar" />
      </Row>
      <Row>
        <StatCard label="Daily average" value={formatMoney(Math.round(totals.yearly / 365), main)} icon="sunny-outline" />
        <StatCard label="Avg per subscription" value={formatMoney(totals.count ? Math.round(totals.monthly / totals.count) : 0, main)} hint="per month" icon="albums-outline" />
      </Row>

      <SectionHeader title="By category" />
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <DonutChart slices={slices} size={140} centerValue={formatMoney(totals.monthly, main, { compact: true })} centerLabel="per month" accessibilityLabel={`Monthly cost by category: ${slices.map((s) => `${s.label} ${formatMoney(s.value, main)}`).join(', ')}`} />
          <Legend items={slices.map((s) => ({ label: s.label, color: s.color, value: formatPercent(s.value / Math.max(1, totals.monthly)) }))} />
        </View>
      </Card>

      <SectionHeader title="Next 12 months" />
      <Card>
        <BarChart data={projection} formatValue={(v) => formatMoney(v, main, { compact: true })} accessibilityLabel="Projected payments for each of the next 12 months" />
        <AppText variant="caption" tone="muted">
          Actual charges per calendar month, including quarterly and yearly renewals.
        </AppText>
      </Card>

      <SectionHeader title="Most expensive (per year)" />
      <Card>
        {ranked.slice(0, 8).map((s) => (
          <View key={s.id} style={{ paddingVertical: 8, gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <AppText variant="label">{s.name}</AppText>
              <AppText variant="label">
                {formatMoney(yearlyCost(s.price, s.billingFrequency), main)}
                <AppText variant="caption" tone="muted">
                  {' '}
                  · {formatMoney(monthlyCost(s.price, s.billingFrequency), main)}/mo
                </AppText>
              </AppText>
            </View>
            <ProgressBar value={yearlyCost(s.price, s.billingFrequency) / maxYear} color={s.color} height={6} />
          </View>
        ))}
      </Card>

      <SectionHeader title="Billing cycles" />
      <Card>
        {freqCounts.map((f) => (
          <View key={f.value} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 }}>
            <AppText>{f.label}</AppText>
            <AppText tone="muted">{f.count}</AppText>
          </View>
        ))}
      </Card>
      {data.some((s) => s.status === 'active' && s.currency !== main) ? (
        <AppText variant="caption" tone="muted">
          Statistics show {main} subscriptions only. Other currencies are never converted.
        </AppText>
      ) : null}
      <View style={{ height: 1, backgroundColor: colors.border, opacity: 0 }} />
    </Screen>
  );
}
