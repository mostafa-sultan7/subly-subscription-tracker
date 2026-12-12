import type { BillingFrequency, SubscriptionStatus } from '@/features/billing';

export interface Subscription {
  id: string;
  name: string;
  /** Minor units of `currency`. */
  price: number;
  currency: string;
  billingFrequency: BillingFrequency;
  startDate: string;
  nextPaymentDate: string;
  /** Day of month the plan renews on (keeps month-end renewals stable). */
  anchorDay: number;
  category: string;
  status: SubscriptionStatus;
  /** Derived convenience flag: status === 'active'. */
  isActive: boolean;
  reminderEnabled: boolean;
  reminderDaysBefore: number;
  notificationId: string | null;
  color: string;
  icon: string;
  notes: string;
  createdAt: string;
}
