import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';

import {
  AppText,
  Button,
  Chip,
  ChipRow,
  ColorPicker,
  DateField,
  IconPicker,
  LoadingView,
  Screen,
  SectionHeader,
  SegmentedControl,
  SelectField,
  SwitchRow,
  TextField,
  type IconName,
} from '@/components/ui';
import catalog from '@/data/catalog.json';
import { getSubscription, saveSubscription } from '@/db/repositories';
import { anchorOf, FREQUENCIES, monthlyCost, rollForward, yearlyCost, type BillingFrequency, type SubscriptionStatus } from '@/features/billing';
import { useMainCurrency, useReminderSettings } from '@/hooks/useSettings';
import { notify } from '@/lib/confirm';
import { isValidDateKey, todayKey } from '@/lib/date';
import { CURRENCIES, formatMoney, getCurrency, parseAmount, toInputString } from '@/lib/money';
import { syncReminder } from '@/services/subscriptions';

const ICONS: readonly IconName[] = ['film', 'musical-notes', 'logo-youtube', 'wifi', 'barbell', 'cloud', 'phone-portrait', 'newspaper', 'game-controller', 'school', 'code-slash', 'brush', 'car', 'flash', 'heart', 'cart', 'book', 'pricetag'];

interface Draft {
  name: string;
  price: string;
  currency: string;
  frequency: BillingFrequency;
  startDate: string;
  nextPaymentDate: string;
  category: string | null;
  status: SubscriptionStatus;
  reminderEnabled: boolean;
  reminderDaysBefore: number;
  color: string;
  icon: IconName;
  notes: string;
}

export default function EditSubscription() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [main] = useMainCurrency();
  const [rem] = useReminderSettings();
  const [loaded, setLoaded] = useState(!id);
  const [d, setD] = useState<Draft>({
    name: '', price: '', currency: main, frequency: 'monthly', startDate: todayKey(), nextPaymentDate: todayKey(),
    category: null, status: 'active', reminderEnabled: true, reminderDaysBefore: rem.defaultDays, color: '#DB2777', icon: 'pricetag', notes: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) {
      setD((x) => ({ ...x, currency: main, reminderDaysBefore: rem.defaultDays }));
      return;
    }
    getSubscription(db, id).then((s) => {
      if (s) {
        setD({
          name: s.name, price: toInputString(s.price, getCurrency(s.currency).decimals), currency: s.currency, frequency: s.billingFrequency,
          startDate: s.startDate, nextPaymentDate: s.nextPaymentDate, category: s.category, status: s.status, reminderEnabled: s.reminderEnabled,
          reminderDaysBefore: s.reminderDaysBefore, color: s.color, icon: s.icon as IconName, notes: s.notes,
        });
      }
      setLoaded(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, id]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((x) => ({ ...x, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const cur = getCurrency(d.currency);
  const price = parseAmount(d.price, cur.decimals);

  const onSave = async () => {
    const e: typeof errors = {};
    if (!d.name.trim()) e.name = 'Enter a name.';
    else if (d.name.trim().length > 50) e.name = 'Keep the name under 50 characters.';
    if (price === null) e.price = 'Enter a valid price.';
    if (!d.category) e.category = 'Choose a category.';
    if (!isValidDateKey(d.nextPaymentDate)) e.nextPaymentDate = 'Choose the next payment date.';
    if (d.startDate > d.nextPaymentDate) e.startDate = 'Start date can’t be after the next payment.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      const anchor = anchorOf(d.nextPaymentDate);
      const next = d.status === 'active' ? rollForward(d.nextPaymentDate, d.frequency, anchor, todayKey()) : d.nextPaymentDate;
      const sid = await saveSubscription(
        db,
        { id, name: d.name, price: price!, currency: d.currency, billingFrequency: d.frequency, startDate: d.startDate, nextPaymentDate: next, category: d.category!, status: d.status, reminderEnabled: d.reminderEnabled, reminderDaysBefore: d.reminderDaysBefore, color: d.color, icon: d.icon, notes: d.notes },
        anchor,
      );
      const saved = await getSubscription(db, sid);
      if (saved) {
        const r = await syncReminder(db, saved, saved.reminderEnabled && saved.status === 'active');
        if (r === 'denied') notify('Reminder not scheduled', 'Notifications are turned off for this app. You can enable them in your device settings.');
      }
      router.back();
    } catch (err) {
      notify('Could not save', err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  if (!loaded) return <LoadingView />;

  return (
    <>
      <Stack.Screen options={{ title: id ? 'Edit subscription' : 'Add subscription' }} />
      <Screen bottomInset footer={<Button title={id ? 'Save changes' : 'Add subscription'} size="lg" onPress={onSave} loading={saving} />}>
        {!id ? (
          <>
            <AppText variant="label" tone="muted">
              Quick add
            </AppText>
            <ChipRow>
              {catalog.presets.map((p) => (
                <Chip
                  key={p.name}
                  label={p.name}
                  icon={p.icon as IconName}
                  color={p.color}
                  selected={d.name === p.name}
                  onPress={() => setD((x) => ({ ...x, name: p.name, category: p.category, icon: p.icon as IconName, color: p.color, frequency: p.frequency as BillingFrequency }))}
                />
              ))}
            </ChipRow>
          </>
        ) : null}
        <TextField label="Name" value={d.name} onChangeText={(v) => set('name', v)} error={errors.name} maxLength={50} placeholder="e.g. Netflix" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextField containerStyle={{ flex: 1 }} label="Price" value={d.price} onChangeText={(v) => set('price', v)} keyboardType="decimal-pad" prefix={cur.symbol} error={errors.price} placeholder="0.00" />
          <View style={{ width: 130 }}>
            <SelectField label="Currency" value={d.currency} searchable onChange={(v) => set('currency', v)} options={CURRENCIES.map((c) => ({ value: c.code, label: c.code, description: c.name }))} />
          </View>
        </View>
        <SelectField label="Billing frequency" value={d.frequency} onChange={(v) => set('frequency', v)} options={FREQUENCIES.map((f) => ({ value: f.value, label: f.label }))} />
        {price !== null && price > 0 ? (
          <AppText variant="caption" tone="muted">
            ≈ {formatMoney(monthlyCost(price, d.frequency), d.currency)} per month · {formatMoney(yearlyCost(price, d.frequency), d.currency)} per year
          </AppText>
        ) : null}
        <DateField label="Next payment" value={d.nextPaymentDate} onChange={(v) => set('nextPaymentDate', v)} error={errors.nextPaymentDate} />
        <DateField label="Started on" value={d.startDate} onChange={(v) => set('startDate', v)} error={errors.startDate} maxDate={d.nextPaymentDate} />
        <SelectField label="Category" value={d.category} onChange={(v) => set('category', v)} error={errors.category} options={catalog.categories.map((c) => ({ value: c, label: c }))} />

        <SectionHeader title="Reminder" />
        <SwitchRow label="Remind me before renewal" value={d.reminderEnabled} onValueChange={(v) => set('reminderEnabled', v)} description={rem.enabled ? `At ${rem.time}` : 'Reminders are turned off in Settings'} />
        {d.reminderEnabled ? (
          <SegmentedControl
            value={String(d.reminderDaysBefore)}
            onChange={(v) => set('reminderDaysBefore', Number(v))}
            options={[
              { value: '0', label: 'Same day' },
              { value: '1', label: '1 day' },
              { value: '2', label: '2 days' },
              { value: '3', label: '3 days' },
              { value: '7', label: '1 week' },
            ]}
          />
        ) : null}

        <SectionHeader title="Status" />
        <SegmentedControl
          value={d.status}
          onChange={(v) => set('status', v)}
          options={[
            { value: 'active', label: 'Active' },
            { value: 'paused', label: 'Paused' },
            { value: 'cancelled', label: 'Cancelled' },
          ]}
        />

        <SectionHeader title="Appearance" />
        <IconPicker value={d.icon} onChange={(v) => set('icon', v)} icons={ICONS} color={d.color} />
        <ColorPicker value={d.color} onChange={(v) => set('color', v)} />
        <TextField label="Notes (optional)" value={d.notes} onChangeText={(v) => set('notes', v)} multiline maxLength={500} placeholder="Plan, account email, how to cancel…" />
      </Screen>
    </>
  );
}
