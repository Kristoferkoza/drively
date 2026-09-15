import 'server-only';

import { clientAddressHeader } from './client-address';
import { backendUrl, getBackendTimeoutMs } from './env';

/**
 * One way out of this server to the backend, for the calls that build their own
 * request instead of going through `api`.
 *
 * Those are the sign-in, registration, password reset and guest exam paths, and
 * they are exactly the ones the backend rate-limits per address. Eleven call
 * sites each remembering to attach the caller's address is eleven chances to
 * forget, and the one that forgets is a limit that counts this server instead
 * of a person.
 */
export const backendFetch = async (
    path: string,
    init?: RequestInit,
): Promise<Response> => {
    const forwarded = await clientAddressHeader();
    return fetch(backendUrl(path), {
        ...init,
        headers: { ...init?.headers, ...forwarded },
        signal: AbortSignal.timeout(getBackendTimeoutMs()),
    });
};
