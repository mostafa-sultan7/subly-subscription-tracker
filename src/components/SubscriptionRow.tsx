import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { AppText, Badge, IconCircle, ListRow, type IconName } from '@/components/ui';
import { FREQUENCIES, daysUntil } from '@/features/billing';
import { formatDate, relativeDay, todayKey } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import type { Subscription } from '@/types/models';

export function SubscriptionRow({ sub, showDue = true }: { sub: Subscription; showDue?: boolean }) {
  const short = FREQUENCIES.find((f) => f.value === sub.billingFrequency)?.short ?? '';
  const d = daysUntil(sub.nextPaymentDate, todayKey());
  const due = d <= 7 ? relativeDay(sub.nextPaymentDate) : formatDate(sub.nextPaymentDate, 'short');
  return (
    <ListRow
      title={sub.name}
      subtitle={sub.status === 'active' ? (showDue ? `Renews ${due.toLowerCase().startsWith('in') ? due : due === 'Today' || due === 'Tomorrow' ? due.toLowerCase() : 'on ' + due} · ${sub.category}` : sub.category) : sub.category}
      leading={<IconCircle icon={sub.icon as IconName} color={sub.color} />}
      right={
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <AppText variant="subheading" tone={sub.status === 'active' ? 'default' : 'subtle'}>
            {formatMoney(sub.price, sub.currency)}
            <AppText variant="caption" tone="muted">
              {short}
            </AppText>
          </AppText>
          {sub.status !== 'active' ? <Badge label={sub.status === 'paused' ? 'Paused' : 'Cancelled'} tone={sub.status === 'paused' ? 'warning' : 'muted'} /> : null}
        </View>
      }
      onPress={() => router.push({ pathname: '/subscription/[id]', params: { id: sub.id } })}
    />
  );
}
