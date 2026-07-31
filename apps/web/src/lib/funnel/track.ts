import { getFunnelSessionKey } from './session';

/**
 * Sending one funnel step to our own event log (L26-FUNNEL-01).
 *
 * Fire and forget, and that is a decision rather than laziness: measurement must
 * never be able to break the page it measures. A failed request, a blocked
 * storage or an offline visit costs one row in the funnel, not a broken search.
 * The backend deduplicates, so a retry we do not attempt is not missed either.
 */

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
    /** Every school on one result page, sent as one request (L26-AN-04). */
    schoolUuids?: string[];
    category?: string;
};

// Same-origin route handler, not the backend directly: only /media/* is
// rewritten, so /api/v1/... would resolve against the web origin. The handler
// also forwards the signed-in user's token, which is how the backend tells
// public traffic from authenticated.
const ENDPOINT = '/api/funnel';

export function trackFunnelEvent(
    eventType: FunnelEventType,
    subject: FunnelEventSubject = {},
): void {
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
