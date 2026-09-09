import 'server-only';

import { buildBackendUrl } from './url';

// Server-only runtime env vars, never NEXT_PUBLIC, so never inlined at build.
// Every caller runs in an already-dynamic context, so no prerender guard is needed.

export function getInternalApiUrl(): string {
    return process.env.INTERNAL_API_URL || '';
}

export function getPublicApiUrl(): string {
    return process.env.PUBLIC_API_URL || '';
}

/** For the fetches that bypass `api()`, because they must not send or refresh a token. */
export const backendUrl = (path: string): string =>
    buildBackendUrl(getInternalApiUrl(), path);
