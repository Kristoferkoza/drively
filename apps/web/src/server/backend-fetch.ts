import 'server-only';

import { clientAddressHeader } from './client-address';
import { backendUrl, getBackendTimeoutMs } from './env';

/**
 * The one way to the backend for calls that build their own request (sign-in, sign-up,
 * password reset, guest exam). The backend rate-limits those per address, so the
 * caller's address is attached here once instead of at every call site.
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
