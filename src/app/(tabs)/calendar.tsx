import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { View } from 'react-native';

import { SubscriptionRow } from '@/components/SubscriptionRow';
import { AppText, Card, Divider, LoadingView, MonthGrid, MonthNavigator, Screen, SectionHeader } from '@/components/ui';
import { occurrencesInRange } from '@/features/billing';
import { listSubscriptions } from '@/db/repositories';
import { useFocusData } from '@/hooks/useAsync';
import { endOfMonth, formatDate, parts, todayKey, type DateKey } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import type { Subscription } from '@/types/models';

export default function Calendar() {
  const db = useSQLiteContext();
  const t = parts(todayKey());
  const [ym, setYm] = useState({ year: t.year, month: t.month });
  const [selected, setSelected] = useState<DateKey>(todayKey());
  const { data, loading } = useFocusData(() => listSubscriptions(db), [db]);
  if (loading || !data) return <LoadingView />;

  const from = `${ym.year}-${String(ym.month).padStart(2, '0')}-01`;
  const to = endOfMonth(from);
  const byDay = new Map<DateKey, Subscription[]>();
  for (const s of data) {
    if (s.status !== 'active') continue;
    for (const d of occurrencesInRange(s.nextPaymentDate, s.billingFrequency, s.anchorDay, from, to)) {
      const list = byDay.get(d) ?? [];
      list.push(s);
      byDay.set(d, list);
    }
  }
  const markers: Record<DateKey, string> = {};
  const heat: Record<DateKey, number> = {};
  for (const [d, subs] of byDay) {
    markers[d] = subs[0]!.color;
    heat[d] = 0.15;
  }
  const monthTotals = new Map<string, number>();
  for (const subs of byDay.values()) for (const s of subs) monthTotals.set(s.currency, (monthTotals.get(s.currency) ?? 0) + s.price);
  const dayList = byDay.get(selected) ?? [];

  return (
    <Screen>
      <Card>
        <MonthNavigator year={ym.year} month={ym.month} onChange={(year, month) => setYm({ year, month })} />
        <MonthGrid year={ym.year} month={ym.month} selected={selected} onSelect={setSelected} markers={markers} heat={heat} weekStartsOn={1} />
      </Card>
      <AppText variant="label" tone="muted">
        {byDay.size === 0
          ? 'No renewals this month.'
          : `${[...byDay.values()].reduce((a, l) => a + l.length, 0)} payments this month · ${[...monthTotals.entries()].map(([c, v]) => formatMoney(v, c)).join(' + ')}`}
      </AppText>
      <SectionHeader title={formatDate(selected, 'long')} />
      <Card>
        {dayList.length === 0 ? (
          <AppText tone="muted">No renewals on this day.</AppText>
        ) : (
          dayList.map((s, i) => (
            <View key={s.id}>
              {i ? <Divider /> : null}
              <SubscriptionRow sub={s} showDue={false} />
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}
