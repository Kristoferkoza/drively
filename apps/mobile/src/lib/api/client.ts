import { type ZodType } from 'zod';

import { clearTokens, getTokens, saveTokens } from '@/lib/auth/storage';
import { API_URL } from '@/lib/env';

import { firstApiMessage } from './firstApiMessage';

export class ApiError extends Error {
    status: number;
    data: unknown;
    /** The machine-readable twin of the body (`codes`), flattened: branch on it, show the message. */
    codes: string[];

    constructor(status: number, message: string, data?: unknown) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.data = data;
        this.codes = apiErrorCodes(data);
    }
}

function apiErrorCodes(data: unknown): string[] {
    if (!data || typeof data !== 'object') return [];
    const flatten = (value: unknown): string[] => {
        if (typeof value === 'string') return [value];
        if (Array.isArray(value)) return value.flatMap(flatten);
        if (value && typeof value === 'object') {
            return Object.values(value).flatMap(flatten);
        }
        return [];
    };
    return flatten((data as { codes?: unknown }).codes);
}

/** Raised when auth cannot be recovered; callers use it to sign out. */
export class AuthError extends ApiError {
    constructor(message = 'Sesja wygasła. Zaloguj się ponownie.') {
        super(401, message);
        this.name = 'AuthError';
    }
}

// Raised when the request never reached the server. `fetch` rejects with a
// TypeError there, which is not an ApiError, so every screen collapsed it into its
// generic fallback. Status 0 deliberately matches none of the code checks.
export class NetworkError extends ApiError {
    constructor(
        message = 'Nie udało się połączyć z serwerem. Sprawdź połączenie z siecią i spróbuj ponownie.',
    ) {
        super(0, message);
        this.name = 'NetworkError';
    }
}

// A phone on a weak cell connection does not get a refused connection, it gets
// silence, and `fetch` waits for the operating system's own limit, which is
// minutes. The screen spins the whole time with nothing to show. Fifteen seconds
// is long enough for a slow uplink to finish a normal request and short enough
// that somebody waiting learns the request is not coming.
export const REQUEST_TIMEOUT_MS = 15_000;

export const TIMEOUT_MESSAGE =
    'Serwer nie odpowiedział na czas. Sprawdź połączenie i spróbuj ponownie.';

/** The id this request travels under, so a support report can quote it.
 *
 * Plain randomness, like the funnel's session key: this correlates one request
 * with one log line, it is not a secret and must not become a device
 * identifier, so it is minted per request and never stored.
 */
function correlationId(): string {
    return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

/** `fetch` that reports an unreachable server as an ApiError like any other. */
async function request(url: string, init: RequestInit): Promise<Response> {
    // `AbortController` rather than `AbortSignal.timeout`: the latter is newer
    // than the engine this app is pinned to, and a missing global here would
    // surface as a crash on a device rather than a red test.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
        return await fetch(url, {
            ...init,
            signal: controller.signal,
            headers: {
                ...(init.headers as Record<string, string> | undefined),
                // The backend echoes this header back and puts it on every log
                // record it writes (`apps/common/observability.py`), so a learner
                // reporting a problem from a phone has something to quote.
                'X-Request-Id': correlationId(),
            },
        });
    } catch {
        // Both arrive as a rejected `fetch`, and they mean different things to
        // whoever is holding the phone: one says the network is gone, the other
        // says the server is taking too long.
        throw controller.signal.aborted
            ? new NetworkError(TIMEOUT_MESSAGE)
            : new NetworkError();
    } finally {
        clearTimeout(timer);
    }
}

function messageFromBody(data: unknown, fallback: string): string {
    // Read any DRF error shape, not just `{"detail": "..."}`: a serializer
    // error such as `{"password": ["hasło zbyt proste"]}` carries the only
    // sentence that says what to fix, and reading only `detail` dropped it.
    return firstApiMessage(data) ?? fallback;
}

// ponytail: single-flight refresh - dedupe concurrent 401s into one refresh call.
// Ceiling: module-global, fine for a single-user mobile client.
let refreshInFlight: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
    if (!refreshInFlight) {
        refreshInFlight = (async () => {
            const { refresh } = await getTokens();
            if (!refresh) throw new AuthError();

            const res = await request(`${API_URL}/api/v1/auth/token/refresh/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                },
                body: JSON.stringify({ refresh }),
            });

            if (!res.ok) {
                await clearTokens();
                throw new AuthError();
            }

            // Refresh rotation is ON on the backend: the response carries a NEW refresh
            // token too. Persist BOTH or the next refresh will fail.
            const data = (await res.json()) as {
                access: string;
                refresh: string;
            };
            await saveTokens(data.access, data.refresh);
            return data.access;
        })().finally(() => {
            refreshInFlight = null;
        });
    }
    return refreshInFlight;
}

type ApiOptions = {
    method?: string;
    body?: unknown;
    headers?: Record<string, string>;
    /** Attach the Bearer token and auto-refresh on 401. Default: true. */
    auth?: boolean;
};

// Everything a request does apart from building itself: attach the token, refresh
// once on 401, map a failure to an error the screens understand, decode the body.
// `apiFetch` and `apiUpload` each carried a copy, so the refresh rule had two homes.
async function sendWithAuth<T>(
    build: (accessToken: string | null) => Promise<Response>,
    { auth, errorMessage }: { auth: boolean; errorMessage: string },
): Promise<T> {
    const accessToken = auth ? (await getTokens()).access : null;
    let res = await build(accessToken);

    // Access tokens live ~15 min. On expiry, refresh once and retry.
    if (res.status === 401 && auth) {
        const newAccess = await refreshAccessToken(); // throws AuthError if unrecoverable
        res = await build(newAccess);
    }

    if (!res.ok) {
        if (res.status === 401) throw new AuthError();
        const data = await res.json().catch(() => null);
        throw new ApiError(
            res.status,
            messageFromBody(data, res.statusText || errorMessage),
            data,
        );
    }

    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
}

export async function apiFetch<T = unknown>(
    path: string,
    options: ApiOptions = {},
): Promise<T> {
    const { method = 'GET', body, headers, auth = true } = options;

    return sendWithAuth<T>(
        (accessToken) =>
            request(`${API_URL}${path}`, {
                method,
                headers: {
                    Accept: 'application/json',
                    ...(body !== undefined
                        ? { 'Content-Type': 'application/json' }
                        : {}),
                    ...(accessToken
                        ? { Authorization: `Bearer ${accessToken}` }
                        : {}),
                    ...headers,
                },
                body: body !== undefined ? JSON.stringify(body) : undefined,
            }),
        { auth, errorMessage: 'Błąd żądania.' },
    );
}

// The content type is deliberately unset, so React Native fills in
// `multipart/form-data` with its own boundary: naming the type by hand drops the
// boundary and the server sees an empty form. A retry is safe, an upload is additive.
export async function apiUpload<T = unknown>(
    path: string,
    form: FormData,
): Promise<T> {
    return sendWithAuth<T>(
        (accessToken) =>
            request(`${API_URL}${path}`, {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    ...(accessToken
                        ? { Authorization: `Bearer ${accessToken}` }
                        : {}),
                },
                body: form,
            }),
        { auth: true, errorMessage: 'Nie udało się wysłać pliku.' },
    );
}

// `apiFetch` plus Zod at the feature boundary. Fetchers that post-process still
// call `apiFetch` directly and validate the relevant slice.
export async function fetchValidated<T>(
    schema: ZodType<T>,
    path: string,
    options?: ApiOptions,
): Promise<T> {
    const payload = await apiFetch(path, options);
    const result = schema.safeParse(payload);
    if (result.success) return result.data;

    // A contract that drifted used to surface as a section rendering nothing. This
    // line is so the developer learns which field moved without attaching a
    // debugger; the path and the issues carry no user data.
    console.error(
        `[api] response did not match the schema: ${path}`,
        result.error.issues.map(
            (issue) => `${issue.path.join('.') || '(root)'}: ${issue.code}`,
        ),
    );
    throw result.error;
}

type TokenPair = { access: string; refresh: string };

/** Email/password login. Stores the returned token pair on success. */
export async function login(email: string, password: string): Promise<void> {
    const res = await request(`${API_URL}/api/v1/auth/token/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
        },
        body: JSON.stringify({ email, password }),
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
        // Unverified accounts get a specific code + a Polish message worth keeping.
        const isUnverified = apiErrorCodes(data).includes('email_not_verified');
        const fallback =
            res.status === 401
                ? 'Nieprawidłowy e-mail lub hasło.'
                : 'Nie udało się zalogować.';
        throw new ApiError(
            res.status,
            isUnverified ? messageFromBody(data, fallback) : fallback,
            data,
        );
    }

    const { access, refresh } = data as TokenPair;
    await saveTokens(access, refresh);
}

/** Best-effort logout: blacklist the refresh token, then clear local storage. */
export async function logout(): Promise<void> {
    const { refresh } = await getTokens();
    if (refresh) {
        await apiFetch('/api/v1/auth/logout/', {
            method: 'POST',
            body: { refresh },
        }).catch(() => {
            // ignore network / blacklist errors - we clear locally regardless
        });
    }
    await clearTokens();
}
