import { redirect } from 'next/navigation';

import { z } from 'zod';

import { HttpError } from '@/lib/errors';

import { api } from './api';
import { CONSENT_PATH, namesPendingLegalAcceptance } from './legal-gate';
import { FORBIDDEN, type Forbidden } from './query-access';
import {
    TOO_MANY_REQUESTS_STATUS,
    readRetryAfterSeconds,
    redirectToRateLimitNotice,
} from './rate-limit';
import { redirectToLogin } from './session-expired';
import type { QueryParams } from './url';

const UNAUTHORIZED_STATUS = 401;

// Carried out of the fetch so the redirect happens outside the catch that logs
// read failures: a rate limit is a known answer, not a failure.
class ThrottledRead extends Error {
    constructor(readonly retryAfterSeconds: number | null) {
        super('THROTTLED_READ');
        this.name = 'ThrottledRead';
    }
}

// Carried the same way, and for the same reason: owing an acceptance is a known
// answer with a screen of its own, not a read that failed.
class PendingLegalAcceptance extends Error {
    constructor() {
        super('PENDING_LEGAL_ACCEPTANCE');
        this.name = 'PendingLegalAcceptance';
    }
}

// And the same again for a session that is gone: the screen it belongs on is
// the login form, which is where the layout sends anybody without one.
class SessionExpired extends Error {
    constructor() {
        super('SESSION_EXPIRED');
        this.name = 'SessionExpired';
    }
}

interface BaseOptions<TFallback = never> {
    params?: QueryParams;
    next?: NextFetchRequestConfig;
    // Statuses that mean "expected missing" and return `null` rather than
    // reaching the error boundary. 401 cannot be one of them: it is answered
    // above with a redirect to the login form, and a guard test keeps it out
    // of both lists.
    nullableStatuses?: readonly number[];
    fallbackStatuses?: readonly number[];
    // The value an expected empty state returns, such as `[]`.
    fallback?: TFallback;
}

interface SelectOptions<S extends z.ZodTypeAny, O> {
    select?: (parsed: z.output<S>) => O;
}

// Deliberately outside the public options, so a plain `query()` cannot return
// FORBIDDEN against a type that does not know about it.
interface ForbiddenAwareOptions {
    forbiddenStatuses?: readonly number[];
}

interface RequiredOptions {
    params?: QueryParams;
    next?: NextFetchRequestConfig;
}

const includesStatus = (
    statuses: readonly number[] | undefined,
    status: number,
): boolean => !!statuses?.includes(status);

// The whole body, because a truncated one cannot be parsed, and a refusal that
// names a code has to be recognised before it can be shortened for a log.
const readErrorBody = async (response: Response): Promise<string> =>
    response.text().catch(() => '');

const ERROR_PREVIEW_LENGTH = 500;

const logReadValidationError = (path: string, error: z.ZodError) => {
    console.error(`[query] Invalid API response for ${path}:`, error);
};

const logReadError = (path: string, error: unknown) => {
    if (error instanceof z.ZodError) {
        logReadValidationError(path, error);
        return;
    }

    if (error instanceof HttpError) {
        console.error(`[query] API request failed for ${path}:`, error);
        return;
    }

    console.error(`[query] Fetch failed for ${path}:`, error);
};

// Shared implementation of query/queryOrForbidden, outside the overloads so
// that queryOrForbidden can pass forbiddenStatuses without breaking the
// public signatures.
async function queryImpl<S extends z.ZodTypeAny, O>(
    path: string,
    schema: S,
    {
        params,
        next,
        nullableStatuses = [],
        fallbackStatuses = [],
        forbiddenStatuses = [],
        fallback,
        select,
    }: BaseOptions<z.output<S> | O> &
        SelectOptions<S, O> &
        ForbiddenAwareOptions = {},
): Promise<z.output<S> | O | Forbidden | null> {
    try {
        const response = await api.get(path, params, next);

        if (!response.ok) {
            if (response.status === TOO_MANY_REQUESTS_STATUS) {
                throw new ThrottledRead(readRetryAfterSeconds(response));
            }

            const body = await readErrorBody(response);

            // Before every other reading of a refusal, including the FORBIDDEN
            // sentinel and the nullable statuses: an account owing an
            // acceptance must reach the consent screen from any address, and
            // rendering a refusal or an empty state would hide the one action
            // that fixes it.
            if (namesPendingLegalAcceptance(body)) {
                throw new PendingLegalAcceptance();
            }

            // Before every fallback: no option list may turn a dead session
            // into an empty list, which is what the comment on
            // `nullableStatuses` has always said and what 31 call sites did.
            if (response.status === UNAUTHORIZED_STATUS) {
                throw new SessionExpired();
            }

            if (includesStatus(forbiddenStatuses, response.status)) {
                return FORBIDDEN;
            }

            if (
                fallback !== undefined &&
                includesStatus(fallbackStatuses, response.status)
            ) {
                return fallback;
            }

            if (includesStatus(nullableStatuses, response.status)) {
                return null;
            }

            throw new HttpError(
                path,
                response.status,
                body.slice(0, ERROR_PREVIEW_LENGTH),
            );
        }

        const raw = await response.json();
        const parsed = schema.parse(raw);

        return select ? select(parsed) : parsed;
    } catch (error) {
        if (error instanceof ThrottledRead) {
            return redirectToRateLimitNotice(error.retryAfterSeconds);
        }

        if (error instanceof PendingLegalAcceptance) {
            redirect(CONSENT_PATH);
        }

        if (error instanceof SessionExpired) {
            await redirectToLogin();
        }

        logReadError(path, error);
        throw error;
    }
}

// `queryRequired` for page data whose absence belongs in the error boundary,
// `query` with `nullableStatuses` for a detail whose 403 or 404 means gone,
// `query` with `fallback` for a list that may legitimately be empty.

// Overload 1: No `select` and no fallback.
export async function query<S extends z.ZodTypeAny>(
    path: string,
    schema: S,
    options?: BaseOptions,
): Promise<z.output<S> | null>;

// Overload 2: No `select`, explicit fallback.
export async function query<S extends z.ZodTypeAny>(
    path: string,
    schema: S,
    options: BaseOptions<z.output<S>> & {
        fallback: z.output<S>;
    },
): Promise<z.output<S>>;

// Overload 3: With `select`, no fallback.
export async function query<S extends z.ZodTypeAny, O>(
    path: string,
    schema: S,
    options: BaseOptions & Required<SelectOptions<S, O>>,
): Promise<O | null>;

// Overload 4: With `select`, explicit fallback.
export async function query<S extends z.ZodTypeAny, O>(
    path: string,
    schema: S,
    options: BaseOptions<O> & Required<SelectOptions<S, O>> & { fallback: O },
): Promise<O>;

// Implementation.
export async function query<S extends z.ZodTypeAny, O>(
    path: string,
    schema: S,
    options: BaseOptions<z.output<S> | O> & SelectOptions<S, O> = {},
): Promise<z.output<S> | O | null> {
    return queryImpl(path, schema, options) as Promise<z.output<S> | O | null>;
}

// A 403 comes back as the FORBIDDEN sentinel rather than dissolving into null,
// so the screen can render a refusal instead of an empty state. 404 stays with
// `nullableStatuses`, and 401 never gets this far: it redirects to the login form.
export async function queryOrForbidden<S extends z.ZodTypeAny>(
    path: string,
    schema: S,
    options: BaseOptions<z.output<S>> = {},
): Promise<z.output<S> | Forbidden | null> {
    return queryImpl(path, schema, {
        ...options,
        forbiddenStatuses: [403],
    }) as Promise<z.output<S> | Forbidden | null>;
}

// Overload 1: No `select` option.
export async function queryRequired<S extends z.ZodTypeAny>(
    path: string,
    schema: S,
    options?: RequiredOptions,
): Promise<z.output<S>>;

// Overload 2: With `select` option.
export async function queryRequired<S extends z.ZodTypeAny, O>(
    path: string,
    schema: S,
    options: RequiredOptions & Required<SelectOptions<S, O>>,
): Promise<O>;

// Implementation.
export async function queryRequired<S extends z.ZodTypeAny, O>(
    path: string,
    schema: S,
    options: RequiredOptions & SelectOptions<S, O> = {},
): Promise<z.output<S> | O> {
    const result = await query(path, schema, {
        ...options,
        nullableStatuses: [],
    });

    if (result === null) {
        throw new HttpError(path, UNAUTHORIZED_STATUS, 'Missing API response.');
    }

    return result;
}
