import { z } from 'zod';

import { HttpError } from '@/lib/errors';

import { api } from './api';
import { FORBIDDEN, type Forbidden } from './query-access';
import {
    TOO_MANY_REQUESTS_STATUS,
    readRetryAfterSeconds,
    redirectToRateLimitNotice,
} from './rate-limit';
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

interface BaseOptions<TFallback = never> {
    params?: QueryParams;
    next?: NextFetchRequestConfig;
    // Statuses that mean "expected missing" and return `null` rather than
    // reaching the error boundary. 401 is never one of them: an expired
    // session has to surface instead of rendering as empty data.
    nullableStatuses?: readonly number[];
    fallbackStatuses?: readonly number[];
    // The value an expected empty state returns, such as `[]`.
    fallback?: TFallback;
}

interface SelectOptions<S extends z.ZodTypeAny, O> {
    select?: (parsed: z.output<S>) => O;
}

// For the implementation and queryOrForbidden only, deliberately outside the
// public BaseOptions so a plain query() can't return FORBIDDEN against a type
// that doesn't know about it. A missing permission is not an empty state
// (DESIGN.md §6).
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

const readErrorPreview = async (response: Response): Promise<string> => {
    const text = await response.text().catch(() => '');
    return text.slice(0, 500);
};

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
                await readErrorPreview(response),
            );
        }

        const raw = await response.json();
        const parsed = schema.parse(raw);

        return select ? select(parsed) : parsed;
    } catch (error) {
        if (error instanceof ThrottledRead) {
            return redirectToRateLimitNotice(error.retryAfterSeconds);
        }

        logReadError(path, error);
        throw error;
    }
}

// Which of the three reads to reach for:
// - `queryRequired` for page data whose absence belongs in the error boundary;
// - `query` with `nullableStatuses` for a detail whose 403 or 404 means gone;
// - `query` with `fallback` for a list or widget that may legitimately be empty.
//
// Validation, unexpected HTTP and network errors are logged with the path and
// rethrown, never turned into empty data.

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
// `nullableStatuses`, and 401 still throws.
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
