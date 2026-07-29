// EXPO_PUBLIC_* is inlined by Expo at build time. See .env.example for how to
// point this at an address your device can actually reach in development.
export const API_URL = (
    process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000'
).replace(/\/$/, '');

// The payment provider's checkout page is served by the web app, so the handoff
// needs its address as well as the API's. Kept separate because in development
// they are different hosts and only one of them is reachable from a device.
export const WEB_URL = (
    process.env.EXPO_PUBLIC_WEB_URL ?? 'http://localhost:3001'
).replace(/\/$/, '');
