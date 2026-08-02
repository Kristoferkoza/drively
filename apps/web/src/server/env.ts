import 'server-only';

import { buildBackendUrl } from './url';

// Server-only runtime env vars (never NEXT_PUBLIC, so never inlined at build).
// Every caller runs in an already-dynamic context (server actions, route
// handlers, cookies(), searchParams), so no noStore()/connection() prerender
// guard is needed here.

export function getInternalApiUrl(): string {
    return process.env.INTERNAL_API_URL || '';
}

export function getPublicApiUrl(): string {
    return process.env.PUBLIC_API_URL || '';
}

/**
 * Absolute URL of a backend path for the fetches that bypass `api()`: the auth
 * flows, the public gateways and the route handlers that proxy one endpoint.
 * They cannot go through `api()` because they must not send or refresh a token,
 * but they all need the same one line, which used to be written out in each of
 * them (L26-HYG-08).
 */
export const backendUrl = (path: string): string =>
    buildBackendUrl(getInternalApiUrl(), path);
