import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';

import { SubscriptionRow } from '@/components/SubscriptionRow';
import { AppText, Card, Chip, ChipRow, Divider, EmptyState, Fab, LoadingView, Screen, SegmentedControl, TextField } from '@/components/ui';
import { listSubscriptions } from '@/db/repositories';
import { monthlyCost, type SubscriptionStatus } from '@/features/billing';
import { useFocusData } from '@/hooks/useAsync';

type Sort = 'next' | 'price' | 'name';

export default function Subscriptions() {
  const db = useSQLiteContext();
  const { data, loading } = useFocusData(() => listSubscriptions(db), [db]);
  const [status, setStatus] = useState<SubscriptionStatus>('active');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('next');

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = (data ?? []).filter((s) => s.status === status && (!q || s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)));
    return filtered.sort((a, b) =>
      sort === 'name'
        ? a.name.localeCompare(b.name)
        : sort === 'price'
          ? monthlyCost(b.price, b.billingFrequency) - monthlyCost(a.price, a.billingFrequency)
          : a.nextPaymentDate.localeCompare(b.nextPaymentDate),
    );
  }, [data, status, query, sort]);

  if (loading || !data) return <LoadingView />;
  const counts = { active: 0, paused: 0, cancelled: 0 };
  for (const s of data) counts[s.status] += 1;

  return (
    <View style={{ flex: 1 }}>
      <Screen contentStyle={{ paddingBottom: 110 }}>
        <SegmentedControl
          value={status}
          onChange={setStatus}
          options={[
            { value: 'active', label: `Active (${counts.active})` },
            { value: 'paused', label: `Paused (${counts.paused})` },
            { value: 'cancelled', label: `Cancelled (${counts.cancelled})` },
          ]}
        />
        <TextField placeholder="Search by name or category" value={query} onChangeText={setQuery} accessibilityLabel="Search subscriptions" />
        <ChipRow>
          <Chip label="Next payment" selected={sort === 'next'} onPress={() => setSort('next')} icon="calendar-outline" />
          <Chip label="Price" selected={sort === 'price'} onPress={() => setSort('price')} icon="cash-outline" />
          <Chip label="Name" selected={sort === 'name'} onPress={() => setSort('name')} icon="text-outline" />
        </ChipRow>
        {list.length === 0 ? (
          <EmptyState
            icon="albums-outline"
            title={query ? 'No matches' : status === 'active' ? 'No active subscriptions' : `No ${status} subscriptions`}
            message={status === 'active' && !query ? 'Tap + to add your first subscription.' : undefined}
          />
        ) : (
          <Card>
            {list.map((s, i) => (
              <View key={s.id}>
                {i ? <Divider /> : null}
                <SubscriptionRow sub={s} />
              </View>
            ))}
          </Card>
        )}
        {status !== 'active' && list.length ? (
          <AppText variant="caption" tone="muted">
            {status === 'paused' ? 'Paused' : 'Cancelled'} subscriptions don’t count toward totals and never send reminders.
          </AppText>
        ) : null}
      </Screen>
      <Fab accessibilityLabel="Add subscription" onPress={() => router.push('/subscription/edit')} />
    </View>
  );
}
