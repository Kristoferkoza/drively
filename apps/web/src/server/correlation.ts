import 'server-only';

import { headers } from 'next/headers';

// The backend mints an id for any request without one, so this is not what makes
// the log searchable. What it adds is the join: a failure on a page traces to the
// backend call behind it.
export const REQUEST_ID_HEADER = 'x-request-id';

/** Outside a request scope `headers()` throws and there is nothing to correlate with. */
export const getCorrelationId = async (): Promise<string> => {
    try {
        const incoming = (await headers()).get(REQUEST_ID_HEADER);
        if (incoming) return incoming;
    } catch {
        // No request scope. Nothing to inherit, so a fresh id is the honest answer.
    }
    return crypto.randomUUID().replaceAll('-', '');
};
