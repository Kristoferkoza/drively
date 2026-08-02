import { type ZodType } from 'zod';

import { clearTokens, getTokens, saveTokens } from '@/lib/auth/storage';
import { API_URL } from '@/lib/env';

export class ApiError extends Error {
    status: number;
    data: unknown;

    constructor(status: number, message: string, data?: unknown) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.data = data;
    }
}

/**
 * Raised when auth cannot be recovered (no refresh token, or the refresh was
 * rejected). Callers (React Query onError / the session) use it to sign out.
 */
export class AuthError extends ApiError {
    constructor(message = 'Sesja wygasła. Zaloguj się ponownie.') {
        super(401, message);
        this.name = 'AuthError';
    }
}

/**
 * Raised when the request never reached the server: wrong API address, backend
 * down, device off the network. `fetch` rejects with a TypeError there, which is
 * not an ApiError, so every screen collapsed it into its generic fallback and
 * the one fact worth knowing was lost. Status 0 means "no HTTP response at all"
 * and deliberately matches none of the code checks callers make.
 */
export class NetworkError extends ApiError {
    constructor() {
        super(
            0,
            'Nie udało się połączyć z serwerem. Sprawdź połączenie z siecią i spróbuj ponownie.',
        );
        this.name = 'NetworkError';
    }
}

/** `fetch` that reports an unreachable server as an ApiError like any other. */
async function request(url: string, init: RequestInit): Promise<Response> {
    try {
        return await fetch(url, init);
    } catch {
        throw new NetworkError();
    }
}

function messageFromBody(data: unknown, fallback: string): string {
    if (data && typeof data === 'object' && 'detail' in data) {
        const detail = (data as { detail?: unknown }).detail;
        if (typeof detail === 'string') return detail;
    }
    return fallback;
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

export async function apiFetch<T = unknown>(
    path: string,
    options: ApiOptions = {},
): Promise<T> {
    const { method = 'GET', body, headers, auth = true } = options;

    const send = (accessToken: string | null) =>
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
        });

    const accessToken = auth ? (await getTokens()).access : null;
    let res = await send(accessToken);

    // Access tokens live ~15 min. On expiry, refresh once and retry.
    if (res.status === 401 && auth) {
        const newAccess = await refreshAccessToken(); // throws AuthError if unrecoverable
        res = await send(newAccess);
    }

    if (!res.ok) {
        if (res.status === 401) throw new AuthError();
        const data = await res.json().catch(() => null);
        throw new ApiError(
            res.status,
            messageFromBody(data, res.statusText || 'Błąd żądania.'),
            data,
        );
    }

    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
}

/**
 * Multipart POST, for endpoints that take a file rather than JSON.
 *
 * It cannot go through `apiFetch`: that one JSON-stringifies the body and sets
 * `Content-Type: application/json`. Here the header is deliberately left unset
 * so React Native fills in `multipart/form-data` together with the boundary it
 * generated - naming the type by hand drops the boundary and the server sees an
 * empty form.
 *
 * The 401-refresh-retry is the same as `apiFetch`, but the FormData is sent
 * twice at most; a retried upload is a new request to the server, which is safe
 * here because attaching a document is additive and the screen sends one file.
 */
export async function apiUpload<T = unknown>(
    path: string,
    form: FormData,
): Promise<T> {
    const send = (accessToken: string | null) =>
        request(`${API_URL}${path}`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                ...(accessToken
                    ? { Authorization: `Bearer ${accessToken}` }
                    : {}),
            },
            body: form,
        });

    let res = await send((await getTokens()).access);

    if (res.status === 401) {
        res = await send(await refreshAccessToken());
    }

    if (!res.ok) {
        if (res.status === 401) throw new AuthError();
        const data = await res.json().catch(() => null);
        throw new ApiError(
            res.status,
            messageFromBody(
                data,
                res.statusText || 'Nie udało się wysłać pliku.',
            ),
            data,
        );
    }

    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
}

// apiFetch + Zod validation at the feature boundary. Replaces the
// `apiFetch(path).then((data) => schema.parse(data))` pattern repeated in every
// fetcher. Fetchers that post-process (unwrap `.items`, filter, fallback on
// 4xx) still call apiFetch directly and validate the relevant slice.
export async function fetchValidated<T>(
    schema: ZodType<T>,
    path: string,
    options?: ApiOptions,
): Promise<T> {
    const payload = await apiFetch(path, options);
    const result = schema.safeParse(payload);
    if (result.success) return result.data;

    // A contract that drifted used to surface as a section that renders nothing:
    // the throw reached React Query, the screen had no error branch, and the
    // learner saw an empty box (L26-MOB-B04). The screens grew their error
    // branches; this line is so the developer learns *which* field moved
    // without attaching a debugger. The path and the issues carry no user data.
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
        const isUnverified =
            !!data &&
            typeof data === 'object' &&
            (data as { code?: string }).code === 'email_not_verified';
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
