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

// Below gunicorn's `--timeout 60`, so a stalled backend ends in this server's
// error rather than a minute of frozen screen.
const DEFAULT_BACKEND_TIMEOUT_MS = 30_000;

/** How long a request to the backend may take, headers and body, before it is aborted. */
export function getBackendTimeoutMs(): number {
    const configured = Number(process.env.BACKEND_TIMEOUT_MS);
    return configured > 0 ? configured : DEFAULT_BACKEND_TIMEOUT_MS;
}

/** For the fetches that bypass `api()`, because they must not send or refresh a token. */
export const backendUrl = (path: string): string =>
    buildBackendUrl(getInternalApiUrl(), path);

/**
 * Where the server reaches its own pages with the reader's cookies. Never the
 * request's origin: that comes from the Host header, which the caller writes.
 */
export function getInternalWebUrl(): string {
    return (
        process.env.INTERNAL_WEB_URL ||
        `http://localhost:${process.env.PORT || '3001'}`
    );
}

/** The system Chromium the image ships; unset uses the browser Playwright installed. */
export function getChromiumExecutablePath(): string | undefined {
    return process.env.CHROMIUM_EXECUTABLE_PATH || undefined;
}
