import { usePreference } from '@/hooks/usePreference';
import { DEFAULT_CURRENCY } from '@/lib/money';

export function useOnboardingDone() {
  return usePreference<boolean>('onboardingDone', false);
}

/** Main currency: totals are shown for this currency first. */
export function useMainCurrency() {
  return usePreference<string>('mainCurrency', DEFAULT_CURRENCY);
}

/** Global switch for renewal reminders and the time of day they fire. */
export function useReminderSettings() {
  return usePreference<{ enabled: boolean; time: string; defaultDays: number }>('reminders', { enabled: true, time: '09:00', defaultDays: 2 });
}
