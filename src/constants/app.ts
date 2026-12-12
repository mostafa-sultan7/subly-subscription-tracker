/** Per-app identity. Every storage key and the database name derive from this. */
export const APP_CONFIG = {
  name: 'Subly',
  storagePrefix: 'subscription-tracker',
  databaseName: 'subscription-tracker.db',
  accent: {
    light: '#DB2777',
    lightSoft: '#FCE7F3',
    dark: '#F9A8D4',
    darkSoft: '#3D1530',
  },
} as const;
