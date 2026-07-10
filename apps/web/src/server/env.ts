import 'server-only';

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
