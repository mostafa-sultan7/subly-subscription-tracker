# Subly

Subly keeps track of subscriptions: Netflix, Spotify, internet, gym, whatever you pay for on repeat. It shows the real monthly and yearly total and reminds you a few days before something renews so you can cancel in time.

<p align="center">
  <img src="docs/screenshots/1-dashboard.png" width="200" alt="Dashboard" />
  <img src="docs/screenshots/2-subscriptions.png" width="200" alt="Subscriptions" />
  <img src="docs/screenshots/3-calendar.png" width="200" alt="Calendar" />
  <img src="docs/screenshots/4-stats.png" width="200" alt="Stats" />
</p>

## Features

- Dashboard with monthly and yearly cost and what's due in the next 7 days
- Presets for common services, or add your own
- Weekly, monthly, quarterly, semi-annual and annual billing
- Active, paused and cancelled lists
- Calendar with renewal days highlighted
- Stats: cost by category and a 12 month projection
- Local renewal reminders, per subscription or globally

It works fully offline. No account, no ads, no analytics, and nothing gets uploaded anywhere.

## Running it

You need Node 20+.

```bash
npm install
npx expo start
```

Then press `a` to open it on an Android emulator, or scan the QR code with Expo Go.

To run the tests:

```bash
npm test
npm run typecheck
```

For a release build: `npx expo prebuild` and then `npx expo run:android --variant release`, or use EAS Build.

## Built with

Expo + React Native, TypeScript, Expo Router, SQLite (expo-sqlite), local notifications (expo-notifications).

```
src/
  app/         screens (Expo Router)
  components/  UI components
  db/          SQLite schema and queries
  features/    business logic + tests
  lib/         helpers (money, dates, ...)
  data/        static JSON content
```

## A few notes

- Different currencies are totalled separately. There's no conversion because there's no internet to fetch rates.
- Next payment dates roll forward automatically. Month-end dates (like the 31st) clamp to the last day of shorter months.

## Privacy

Privacy policy: https://mostafa-sultan7.github.io/apps-privacy/com.mostafasultan.subly/
