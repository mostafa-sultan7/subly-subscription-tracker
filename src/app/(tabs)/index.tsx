import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';

import { SubscriptionRow } from '@/components/SubscriptionRow';
import { AppText, Button, Card, Divider, EmptyState, Fab, FadeIn, LoadingView, Row, Screen, SectionHeader, StatCard } from '@/components/ui';
import { listSubscriptions } from '@/db/repositories';
import { daysUntil, monthlyCost, totalsByCurrency } from '@/features/billing';
import { useFocusData } from '@/hooks/useAsync';
import { useMainCurrency } from '@/hooks/useSettings';
import { todayKey } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import { loadSamples } from '@/services/sampleData';

export default function Dashboard() {
  const db = useSQLiteContext();
  const [main] = useMainCurrency();
  const { data, loading, reload } = useFocusData(() => listSubscriptions(db), [db]);
  if (loading || !data) return <LoadingView />;

  const today = todayKey();
  const active = data.filter((s) => s.status === 'active');
  const totals = totalsByCurrency(data);
  const mainTotals = totals.get(main) ?? { monthly: 0, yearly: 0, count: 0 };
  const others = [...totals.entries()].filter(([c]) => c !== main);
  const upcoming = active.filter((s) => daysUntil(s.nextPaymentDate, today) <= 30).sort((a, b) => a.nextPaymentDate.localeCompare(b.nextPaymentDate));
  const expensive = [...active].sort((a, b) => monthlyCost(b.price, b.billingFrequency) - monthlyCost(a.price, a.billingFrequency)).slice(0, 3);
  const dueThisWeek = upcoming.filter((s) => daysUntil(s.nextPaymentDate, today) <= 7);

  return (
    <View style={{ flex: 1 }}>
      <Screen contentStyle={{ paddingBottom: 110 }}>
        <FadeIn>
          <Card tone="primary">
            <AppText variant="label" tone="onPrimary" style={{ opacity: 0.85 }}>
              Per month
            </AppText>
            <AppText variant="display" tone="onPrimary">
              {formatMoney(mainTotals.monthly, main)}
            </AppText>
            <AppText variant="label" tone="onPrimary" style={{ opacity: 0.9 }}>
              {formatMoney(mainTotals.yearly, main)} per year · {mainTotals.count} active
            </AppText>
            {others.length ? (
              <AppText variant="caption" tone="onPrimary" style={{ opacity: 0.85, marginTop: 6 }}>
                Plus {others.map(([c, t]) => `${formatMoney(t.monthly, c)}/mo`).join(', ')} in other currencies (not converted)
              </AppText>
            ) : null}
          </Card>
        </FadeIn>
        <Row>
          <StatCard label="Active" value={String(active.length)} icon="checkmark-circle" tone="success" />
          <StatCard label="Due in 7 days" value={String(dueThisWeek.length)} icon="alarm" tone={dueThisWeek.length ? 'warning' : 'default'} />
        </Row>

        {data.length === 0 ? (
          <Card>
            <EmptyState icon="albums-outline" title="No subscriptions yet" message="Add Netflix, Spotify, your gym or internet plan to see what you really pay each month." actionLabel="Add subscription" onAction={() => router.push('/subscription/edit')} />
            <Button
              title="Load examples"
              variant="ghost"
              icon="sparkles-outline"
              onPress={async () => {
                await loadSamples(db, main);
                await reload();
              }}
            />
          </Card>
        ) : (
          <>
            <SectionHeader title="Upcoming renewals" actionLabel="Calendar" onAction={() => router.push('/(tabs)/calendar')} />
            <Card>
              {upcoming.length === 0 ? (
                <AppText tone="muted">Nothing renews in the next 30 days.</AppText>
              ) : (
                upcoming.slice(0, 6).map((s, i) => (
                  <View key={s.id}>
                    {i ? <Divider /> : null}
                    <SubscriptionRow sub={s} />
                  </View>
                ))
              )}
            </Card>
            {expensive.length ? (
              <>
                <SectionHeader title="Most expensive" actionLabel="Statistics" onAction={() => router.push('/(tabs)/statistics')} />
                <Card>
                  {expensive.map((s, i) => (
                    <View key={s.id}>
                      {i ? <Divider /> : null}
                      <SubscriptionRow sub={s} showDue={false} />
                    </View>
                  ))}
                </Card>
              </>
            ) : null}
          </>
        )}
      </Screen>
      <Fab accessibilityLabel="Add subscription" onPress={() => router.push('/subscription/edit')} />
    </View>
  );
}
