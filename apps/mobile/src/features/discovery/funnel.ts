import { API_URL } from '@/lib/env';

// The same funnel steps the web records; without them the report would see half
// the traffic. Unlike web the phone talks to the backend directly, because the
// endpoint is public and there is no same-origin problem to solve. The Bearer
// header rides along, so the backend still decides `is_authenticated` itself.

export type FunnelEventType =
    'SEARCH_RESULTS' | 'SEARCH_NO_RESULTS' | 'SCHOOL_OPENED' | 'OFFER_OPENED';

// One token per app run. The phone has no browser session to hang this on, and
// a value that survived restarts would quietly become a device identifier -
// exactly what the log is built not to hold.
let sessionKey: string | null = null;

function getSessionKey(): string {
    // Plain randomness on purpose: this groups steps of one visit and is not a
    // secret, so it needs no crypto dependency to generate.
    sessionKey ??= [
        Date.now().toString(36),
        Math.random().toString(36).slice(2, 12),
        Math.random().toString(36).slice(2, 12),
    ].join('-');
    return sessionKey;
}

export function trackFunnelEvent(
    eventType: FunnelEventType,
    subject: { schoolUuid?: string; category?: string } = {},
): void {
    // Fire and forget: measurement must never break the screen it measures, and
    // the backend deduplicates, so a lost request costs one row.
    void fetch(`${API_URL}/api/v1/schools/public/funnel-events/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            eventType,
            sessionKey: getSessionKey(),
            ...subject,
        }),
    }).catch(() => {
        // Offline is the normal case on a phone, not an error worth surfacing.
    });
}
