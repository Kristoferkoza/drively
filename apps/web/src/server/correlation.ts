import 'server-only';

import { headers } from 'next/headers';

// One identifier shared by a click and the backend work it causes. The backend
// generates an id for any request without one, so this is not required for the
// log to be searchable. What it adds is the join: a failure reported on a page
// traces to the backend call behind it, not to whatever else happened.
export const REQUEST_ID_HEADER = 'x-request-id';

/**
 * The id for the request being served, reused if the caller sent one.
 *
 * Outside a request scope - a build-time prerender, for instance - `headers()`
 * throws, and there is genuinely nothing to correlate with. An id is minted so
 * the backend still gets one rather than falling back to its own.
 */
export const getCorrelationId = async (): Promise<string> => {
    try {
        const incoming = (await headers()).get(REQUEST_ID_HEADER);
        if (incoming) return incoming;
    } catch {
        // No request scope. Nothing to inherit, so a fresh id is the honest answer.
    }
    return crypto.randomUUID().replaceAll('-', '');
};
