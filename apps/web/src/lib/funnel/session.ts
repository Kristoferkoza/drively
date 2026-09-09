import { BRAND_SLUG } from '@/lib/brand';

// The opaque token that groups one visit's funnel steps. `sessionStorage` and
// not a cookie or `localStorage`, on purpose: a cookie would travel with every
// request and start looking like tracking, and `localStorage` would outlive the
// journey and turn a per-visit id into a per-device one. It maps to nothing and
// identifies nobody.

const STORAGE_KEY = `${BRAND_SLUG}.funnel.session`;

function newToken(): string {
    // crypto.randomUUID is available in every browser this app supports; the
    // fallback exists so a server render or an old embedded webview degrades to
    // a usable token instead of throwing.
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
        return crypto.randomUUID();
    }
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/** Null on the server, where there is no visit and nothing to record. */
export function getFunnelSessionKey(): string | null {
    if (typeof window === 'undefined') return null;

    try {
        const existing = window.sessionStorage.getItem(STORAGE_KEY);
        if (existing) return existing;

        const token = newToken();
        window.sessionStorage.setItem(STORAGE_KEY, token);
        return token;
    } catch {
        // Private mode and blocked storage both throw here. Measurement is not
        // worth breaking a page over, so the funnel simply loses this visit.
        return null;
    }
}
