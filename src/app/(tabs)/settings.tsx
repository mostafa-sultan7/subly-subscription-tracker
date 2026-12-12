import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, Screen, SectionHeader, SegmentedControl, SelectField, SwitchRow, ThemeModePicker, TimeField } from '@/components/ui';
import { AboutSection } from '@/components/AboutSection';
import { APP_CONFIG } from '@/constants/app';
import { useMainCurrency, useReminderSettings } from '@/hooks/useSettings';
import { confirmDestructive, notify } from '@/lib/confirm';
import { CURRENCIES } from '@/lib/money';
import { cancelAllNotifications, ensureNotificationPermission } from '@/services/notifications';
import { loadSamples } from '@/services/sampleData';
import { resyncAllReminders } from '@/services/subscriptions';

export default function Settings() {
  const db = useSQLiteContext();
  const [main, setMain] = useMainCurrency();
  const [rem, setRem] = useReminderSettings();
  const [permNote, setPermNote] = useState<string | null>(null);

  const update = async (next: typeof rem) => {
    setRem(next);
    if (next.enabled) {
      const p = await ensureNotificationPermission();
      setPermNote(p === 'granted' ? null : p === 'denied' ? 'Notifications are blocked for this app. Enable them in system settings to get reminders.' : 'Reminders aren’t available on this platform.');
    }
    await resyncAllReminders(db, next);
  };

  return (
    <Screen>
      <SectionHeader title="Reminders" />
      <Card>
        <View style={{ gap: 12 }}>
          <SwitchRow label="Renewal reminders" description="A local notification before each payment" value={rem.enabled} onValueChange={(enabled) => void update({ ...rem, enabled })} />
          {permNote ? (
            <AppText variant="caption" tone="warning">
              {permNote}
            </AppText>
          ) : null}
          <TimeField label="Reminder time" value={rem.time} onChange={(time) => void update({ ...rem, time })} />
          <SegmentedControl
            label="Default for new subscriptions"
            value={String(rem.defaultDays)}
            onChange={(v) => setRem({ ...rem, defaultDays: Number(v) })}
            options={[
              { value: '0', label: 'Same day' },
              { value: '1', label: '1 day' },
              { value: '3', label: '3 days' },
              { value: '7', label: '1 week' },
            ]}
          />
        </View>
      </Card>
      <SectionHeader title="Preferences" />
      <Card>
        <View style={{ gap: 16 }}>
          <SelectField label="Main currency" value={main} searchable onChange={setMain} options={CURRENCIES.map((c) => ({ value: c.code, label: `${c.code} · ${c.name}`, description: c.symbol }))} />
          <ThemeModePicker />
        </View>
      </Card>
      <SectionHeader title="Data" />
      <Card>
        <View style={{ gap: 10 }}>
          <Button title="Load example subscriptions" variant="secondary" icon="sparkles-outline" onPress={async () => { await loadSamples(db, main); notify('Examples added'); }} />
          <Button
            title="Delete all subscriptions"
            variant="danger"
            icon="trash-outline"
            onPress={async () => {
              if (await confirmDestructive('Delete everything?', 'All subscriptions and scheduled reminders will be removed.', 'Delete everything')) {
                await cancelAllNotifications();
                await db.runAsync('DELETE FROM subscriptions');
                notify('All data deleted');
              }
            }}
          />
        </View>
      </Card>
      <AppText variant="caption" tone="subtle" align="center">
        {APP_CONFIG.name} never connects to payment providers and never charges you. It only tracks what you enter.
      </AppText>
      <AboutSection />
    </Screen>
  );
}
