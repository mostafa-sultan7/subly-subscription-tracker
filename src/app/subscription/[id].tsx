import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';

import { AppText, Badge, Button, Card, Divider, EmptyState, IconButton, IconCircle, LoadingView, Row, Screen, StatCard, type IconName } from '@/components/ui';
import { deleteSubscription, getSubscription, setNextPayment, setStatus } from '@/db/repositories';
import { FREQUENCIES, daysUntil, monthlyCost, nextBillingDate, occurrencesInRange, rollForward, yearlyCost } from '@/features/billing';
import { useFocusData } from '@/hooks/useAsync';
import { useReminderSettings } from '@/hooks/useSettings';
import { confirmDestructive } from '@/lib/confirm';
import { addYears, diffDays, formatDate, relativeDay, todayKey } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import { cancelNotification } from '@/services/notifications';
import { syncReminder } from '@/services/subscriptions';

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, gap: 12 }}>
      <AppText tone="muted">{label}</AppText>
      <AppText style={{ flexShrink: 1, textAlign: 'right' }}>{value}</AppText>
    </View>
  );
}

export default function SubscriptionDetails() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [rem] = useReminderSettings();
  const { data: s, loading, reload } = useFocusData(() => getSubscription(db, id), [db, id]);

  if (loading) return <LoadingView />;
  if (!s) return <Screen><EmptyState icon="alert-circle-outline" title="Subscription not found" actionLabel="Go back" onAction={() => router.back()} /></Screen>;

  const today = todayKey();
  const freq = FREQUENCIES.find((f) => f.value === s.billingFrequency)!;
  const upcoming = s.status === 'active' ? occurrencesInRange(s.nextPaymentDate, s.billingFrequency, s.anchorDay, today, addYears(today, 1)).slice(0, 4) : [];
  const months = Math.max(0, Math.floor(diffDays(s.startDate, today) / 30.44));
  const d = daysUntil(s.nextPaymentDate, today);

  const changeStatus = async (status: 'active' | 'paused' | 'cancelled') => {
    if (status === 'active') {
      const next = rollForward(s.nextPaymentDate, s.billingFrequency, s.anchorDay, today);
      if (next !== s.nextPaymentDate) await setNextPayment(db, s.id, next);
    }
    await setStatus(db, s.id, status);
    const fresh = await getSubscription(db, s.id);
    if (fresh) await syncReminder(db, fresh, status === 'active' && fresh.reminderEnabled);
    await reload();
  };

  return (
    <>
      <Stack.Screen options={{ title: s.name, headerRight: () => <IconButton icon="create-outline" accessibilityLabel="Edit subscription" onPress={() => router.push({ pathname: '/subscription/edit', params: { id: s.id } })} /> }} />
      <Screen>
        <Card>
          <View style={{ alignItems: 'center', gap: 8 }}>
            <IconCircle icon={s.icon as IconName} color={s.color} size={64} />
            <AppText variant="title">{s.name}</AppText>
            <AppText variant="heading">
              {formatMoney(s.price, s.currency)}
              <AppText tone="muted"> {freq.label.toLowerCase()}</AppText>
            </AppText>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Badge label={s.category} tone="muted" />
              <Badge label={s.status === 'active' ? 'Active' : s.status === 'paused' ? 'Paused' : 'Cancelled'} tone={s.status === 'active' ? 'success' : s.status === 'paused' ? 'warning' : 'muted'} />
            </View>
          </View>
        </Card>
        <Row>
          <StatCard label="Per month" value={formatMoney(monthlyCost(s.price, s.billingFrequency), s.currency)} />
          <StatCard label="Per year" value={formatMoney(yearlyCost(s.price, s.billingFrequency), s.currency)} />
        </Row>
        <Card>
          {s.status === 'active' ? <Field label="Next payment" value={`${formatDate(s.nextPaymentDate, 'long')} (${relativeDay(s.nextPaymentDate).toLowerCase()})`} /> : null}
          <Divider />
          <Field label="Reminder" value={!s.reminderEnabled || s.status !== 'active' ? 'Off' : !rem.enabled ? 'Off in Settings' : `${s.reminderDaysBefore === 0 ? 'Same day' : `${s.reminderDaysBefore} day${s.reminderDaysBefore === 1 ? '' : 's'} before`} at ${rem.time}`} />
          <Divider />
          <Field label="Subscribed since" value={`${formatDate(s.startDate)}${months ? ` · ${months} month${months === 1 ? '' : 's'}` : ''}`} />
          {s.notes ? (
            <>
              <Divider />
              <Field label="Notes" value={s.notes} />
            </>
          ) : null}
        </Card>
        {upcoming.length ? (
          <Card>
            <AppText variant="subheading" style={{ marginBottom: 6 }}>
              Upcoming payments
            </AppText>
            {upcoming.map((u) => (
              <View key={u} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 }}>
                <AppText>{formatDate(u, 'long')}</AppText>
                <AppText tone="muted">{formatMoney(s.price, s.currency)}</AppText>
              </View>
            ))}
          </Card>
        ) : null}
        {s.status === 'active' && d <= 0 ? (
          <Button
            title="Mark this payment as done"
            icon="checkmark"
            variant="secondary"
            onPress={async () => {
              await setNextPayment(db, s.id, nextBillingDate(s.nextPaymentDate, s.billingFrequency, s.anchorDay));
              const fresh = await getSubscription(db, s.id);
              if (fresh) await syncReminder(db, fresh);
              await reload();
            }}
          />
        ) : null}
        {s.status === 'active' ? (
          <Row>
            <Button title="Pause" variant="secondary" icon="pause" style={{ flex: 1 }} onPress={() => changeStatus('paused')} />
            <Button title="Cancel plan" variant="ghost" icon="close-circle-outline" style={{ flex: 1 }} onPress={() => changeStatus('cancelled')} />
          </Row>
        ) : (
          <Button title="Reactivate" icon="play" onPress={() => changeStatus('active')} />
        )}
        <Button
          title="Delete"
          variant="danger"
          icon="trash-outline"
          onPress={async () => {
            if (await confirmDestructive('Delete subscription?', `${s.name} and its reminder will be removed.`)) {
              await cancelNotification(s.notificationId);
              await deleteSubscription(db, s.id);
              router.back();
            }
          }}
        />
        <AppText variant="caption" tone="subtle" align="center">
          Marking a plan as cancelled here doesn’t cancel it with the provider.
        </AppText>
      </Screen>
    </>
  );
}
