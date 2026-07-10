// EXPO_PUBLIC_* is inlined by Expo at build time. See .env.example for how to
// point this at an address your device can actually reach in development.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000').replace(
  /\/$/,
  '',
);
