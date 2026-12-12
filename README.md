<div align="center">

<img src="docs/icon.png" alt="Subly icon" width="120" height="120" />

# 🔁 Subly

**Track subscriptions, see their real monthly cost and get renewal reminders.**

![Expo](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white) ![React Native](https://img.shields.io/badge/React_Native-0.88.1-61DAFB?logo=react&logoColor=black) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white) ![SQLite](https://img.shields.io/badge/SQLite-on--device-003B57?logo=sqlite&logoColor=white) ![Offline](https://img.shields.io/badge/100%25-offline-2ea44f) ![Platform](https://img.shields.io/badge/platform-Android%20%7C%20iOS-lightgrey)

</div>

---

Subly shows you what your subscriptions really cost and reminds you before each one renews. Streaming, music, internet, the gym, apps: add them once and see your total monthly and yearly cost, what is due this week and which plans cost you the most. No account and no internet connection needed.

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/screenshots/1-dashboard.png" alt="Dashboard" width="220"/><br/><sub><b>Dashboard</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/2-subscriptions.png" alt="Subscriptions" width="220"/><br/><sub><b>Subscriptions</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/3-calendar.png" alt="Calendar" width="220"/><br/><sub><b>Calendar</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/4-stats.png" alt="Stats" width="220"/><br/><sub><b>Stats</b></sub></td>
  </tr>
</table>

## ✨ Highlights

- Dashboard with your total monthly and yearly cost, active subscriptions, payments due in the next 7 days, upcoming renewals and your most expensive plans
- Add subscriptions quickly with ready-made presets for common services, or enter your own
- Weekly, monthly, quarterly, semi-annual or annual billing, with a live monthly and yearly equivalent as you type
- Next payment date, start date, category, icon, color and notes for every plan
- Active, Paused and Cancelled lists with search and sorting by next payment, monthly price or name
- Subscription details with the next four payment dates, mark today's payment as done, pause, cancel or reactivate
- Calendar view with every renewal day highlighted and a monthly total
- Statistics: monthly, yearly and daily cost, average per subscription, spending by category, a 12-month projection of upcoming charges and your billing-cycle mix

## 🔒 Privacy first

- **No account, no sign-up.** Open the app and start.
- **No internet required.** Everything is stored and computed on the device.
- **No ads, no trackers, no analytics.**
- Privacy policy: <https://mostafa-sultan7.github.io/apps-privacy/com.mostafasultan.subly/>

## Features

- **Onboarding** with main-currency selection.
- **Dashboard:** total monthly and yearly cost (main currency; other currencies are listed separately and never converted), active count, payments due in 7 days, upcoming renewals (30 days) and most expensive subscriptions.
- **My subscriptions:** Active, Paused and Cancelled tabs, search, and sorting by next payment, monthly price or name.
- **Add / edit subscription:** quick-add presets (Netflix, Spotify, YouTube Premium, Internet, Gym…), name, price, currency, frequency (weekly, monthly, quarterly, semi-annually, annually) with a live monthly and yearly equivalent, next payment date, start date, category, reminder on/off and lead time, status, icon, color and notes.
- **Subscription details:** monthly and yearly cost, next payment, reminder status, subscribed-since, the next four payment dates, mark today's payment as done, pause, cancel, reactivate and delete.
- **Calendar:** month grid with every renewal day highlighted (weekly plans show every week), per-day list and monthly total.
- **Statistics:** monthly, yearly and daily cost, average per subscription, category donut, a projection of actual charges for the next 12 months, most expensive plans and billing-cycle mix.
- **Reminders:** a local notification N days before each renewal at a time you choose. You can turn reminders off globally or per subscription. Paused and cancelled plans never notify.
- **Automatic roll-forward:** when a renewal date passes while the app is closed, the next payment date moves forward on launch and the reminder is rescheduled.

## Calculations

- Yearly cost = price × payments per year (weekly 52, monthly 12, quarterly 4, semi-annual 2, annual 1).
- Monthly equivalent = yearly ÷ 12, rounded to the nearest minor unit (a weekly $5 plan is $21.67/month, not $20).
- Month-end renewals keep their day: Jan 31 → Feb 28 → Mar 31.
- Paused and cancelled subscriptions are excluded from all totals.

## Data model (SQLite)

`subscriptions`: id, name, price (minor units), currency, billing_frequency, start_date, next_payment_date, anchor_day, category, status (`active`/`paused`/`cancelled`; `isActive` is derived), reminder_enabled, reminder_days_before, notification_id, color, icon, notes, created_at.

AsyncStorage keeps: main currency, reminder settings (enabled, time, default lead days), theme and onboarding flag. Categories and presets ship in `src/data/catalog.json`.

## Tests

`src/features/__tests__/billing.test.ts` covers monthly and yearly equivalents for every frequency, month-end and leap-year anchoring, roll-forward, occurrences in a range (weekly and monthly), reminder dates, per-currency totals that ignore paused and cancelled plans, and category ranking.

## Native permissions

| Permission | When |
| --- | --- |
| Notifications | Requested the first time you save a subscription with a reminder (or turn reminders on in Settings). If you deny it, the app keeps working and says reminders couldn't be scheduled. |

The app never connects to payment providers and never charges anything.

## Getting started

Requirements: Node.js 20+ and npm. For a phone, install **Expo Go** or build a development client (see below).

```bash
npm install
npm start            # starts the Expo dev server; press a (Android) or i (iOS)
```

Useful scripts:

| Command | What it does |
| --- | --- |
| `npm start` | Start the Metro dev server |
| `npm run android` / `npm run ios` | Start and open on a device or emulator |
| `npm run typecheck` | `tsc --noEmit` with strict mode |
| `npm test` | Run the Jest unit tests |

### Production builds

The project uses Continuous Native Generation (no committed `ios/` or `android/` folders).

```bash
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest build --platform ios --profile production
# or build locally (requires Android Studio / Xcode):
npx expo run:android --variant release
npx expo run:ios --configuration Release
```

Run `npx eas-cli@latest build:configure` once to create `eas.json`. The bundle identifiers in `app.json` (`com.offline.*`) are placeholders, so change them to your own before publishing.

## Offline guarantee

- No backend, no accounts, no analytics, no network requests anywhere in the code.
- All data lives on the device (SQLite and/or AsyncStorage). Static content ships as JSON in `src/data/`.
- Exports go through the operating system's share sheet; the app itself never uploads anything.
- The test for this: put the device in airplane mode and use the app normally.

## Architecture

```
src/
  app/            Expo Router screens (file-based routes). Only UI + wiring.
  components/
    ui/           Design-system kit: Text, Card, Button, fields, pickers, charts, onboarding…
    AppProviders  Safe area, theme, navigation theme, status bar
  hooks/          React hooks (data loading on focus, persisted preferences, settings)
  services/       Side-effects: notifications, sharing/export, domain services
  db/             SQLite schema, versioned migrations (PRAGMA user_version) and repositories
  features/       Pure business logic (no React, no I/O) + unit tests
  lib/            Pure utilities: money (integer minor units), dates (timezone-safe day keys), CSV, ids, validation
  types/          Domain models
  constants/      App identity, icon sets and other constants
  data/           Static JSON content
  theme/          Design tokens (colors for light/dark, spacing, radius, typography) and ThemeProvider
```

Principles:

- **Business logic is pure and tested.** Screens call repositories/services; calculations live in `src/features` and `src/lib`.
- **Money is stored as integers** in minor units (cents) and formatted only for display.
- **Dates are local calendar days** (`YYYY-MM-DD`). Day arithmetic happens in UTC on those keys, so daylight-saving changes and time zones never shift a day.
- **Light and dark mode** follow the system by default and can be overridden in Settings.
- **Accessibility:** every interactive element has a role and label; touch targets are at least 44pt; charts carry text descriptions.

## Shared dependencies

| Package | Why |
| --- | --- |
| `expo`, `react`, `react-native` | Runtime |
| `expo-router`, `react-native-screens`, `react-native-safe-area-context`, `react-native-gesture-handler` | Navigation |
| `expo-sqlite` | Structured local database |
| `@react-native-async-storage/async-storage` | Small preferences (theme, currency, onboarding flag) |
| `expo-notifications` | Local (on-device) scheduled notifications. No push service is used |
| `expo-file-system`, `expo-sharing` | Writing export files and opening the share sheet |
| `react-native-svg` | Charts and rings |
| `@expo/vector-icons` | Icons |
| `expo-haptics` | Subtle tap feedback |
| `expo-clipboard` | Copy to clipboard |
| `expo-status-bar`, `expo-constants`, `expo-linking`, `expo-font`, `expo-splash-screen` | Standard Expo app plumbing |
| `jest`, `babel-jest`, `@types/jest` (dev) | Unit tests |

Packages an app doesn't use have been removed from its `package.json`.

## Verification performed

- `npm run typecheck`: passes with `strict` and `noUncheckedIndexedAccess`
- `npm test`: all suites pass
- `npx expo export --platform android`: bundles successfully with networking disabled (`EXPO_OFFLINE=1`)
- Screens were rendered and exercised in a headless browser (light and dark) to check for runtime errors.

---

<div align="center">

**Subly** v1.0.0 · `com.mostafasultan.subly` · Built with Expo + React Native + TypeScript

Made by [Mostafa Sultan](https://github.com/mostafa-sultan7)

</div>
