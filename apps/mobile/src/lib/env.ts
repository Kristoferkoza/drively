import Constants from 'expo-constants';

// In development the device downloads the bundle from Metro, so the machine
// running the backend is by definition reachable at the host it just fetched
// from. Deriving the address from there instead of hardcoding one is what lets
// the app work from a different network without editing any file: a new Wi-Fi
// means a new Metro host, and the API host follows it.
//
// `hostUri` is "<host>:<port>" of the dev server (for example
// "192.168.0.106:8081"). It is absent in a production build, where the explicit
// EXPO_PUBLIC_* values are the only source.
function devHost(): string | null {
    const host = Constants.expoConfig?.hostUri?.split(':')[0];
    if (!host) return null;
    // A simulator reports the machine itself, which the explicit defaults below
    // already describe; only a real LAN address is worth deriving from.
    return host === 'localhost' || host === '127.0.0.1' ? null : host;
}

function devUrl(port: number): string | null {
    const host = devHost();
    return host ? `http://${host}:${port}` : null;
}

const trimSlash = (url: string) => url.replace(/\/$/, '');

// Precedence: an explicit EXPO_PUBLIC_* value always wins, so a tunnel, a
// staging host or the Android emulator alias can still be pinned by hand.
export const API_URL = trimSlash(
    process.env.EXPO_PUBLIC_API_URL ?? devUrl(8000) ?? 'http://localhost:8000',
);

// The payment provider's checkout page is served by the web app, so the handoff
// needs its address as well as the API's.
export const WEB_URL = trimSlash(
    process.env.EXPO_PUBLIC_WEB_URL ?? devUrl(3001) ?? 'http://localhost:3001',
);
