import { isRouteDisabled } from '@/lib/feature-flags';
import { webApiRoutes } from '@/lib/routes';

import { getFunnelSessionKey } from './session';

// Fire and forget by decision: measurement must never break the page it measures.
// A failed request costs one row in the funnel, not a broken search, and the
// backend deduplicates.

export const FUNNEL_EVENTS = [
    'SEARCH_RESULTS',
    'SEARCH_NO_RESULTS',
    'SCHOOL_LISTED',
    'SCHOOL_OPENED',
    'OFFER_OPENED',
    'LEAD_SUBMITTED',
    'CHECKOUT_STARTED',
    'ACCOUNT_CREATED',
    'PAYMENT_STARTED',
    'PAYMENT_SUCCEEDED',
    'PAYMENT_ABANDONED',
] as const;

export type FunnelEventType = (typeof FUNNEL_EVENTS)[number];

type FunnelEventSubject = {
    schoolUuid?: string;
    /** Every school on one result page, sent as one request. */
    schoolUuids?: string[];
    category?: string;
};

// Same-origin route handler, not the backend: only `/media/*` is rewritten, so
// `/api/v1/...` would resolve against the web origin. The handler forwards the
// token, which is how the backend tells public traffic from authenticated.
const ENDPOINT = webApiRoutes.funnelEvents.format();

export function trackFunnelEvent(
    eventType: FunnelEventType,
    subject: FunnelEventSubject = {},
): void {
    // The route goes off with its module, and a step sent to it is a 404 in the console.
    if (isRouteDisabled(ENDPOINT)) return;

    const sessionKey = getFunnelSessionKey();
    if (!sessionKey) return;

    const body = JSON.stringify({ eventType, sessionKey, ...subject });

    // keepalive, so a step recorded as the learner navigates away (checkout
    // start, payment abandoned) is not cancelled by the page unload.
    void fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
        credentials: 'include',
    }).catch(() => {
        // Deliberately silent: see the module docstring.
    });
}
