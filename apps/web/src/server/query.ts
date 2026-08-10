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

/**
 * A throttled read, carried out of the fetch so the redirect happens outside
 * the catch that logs read failures. Hitting a rate limit is a known answer
 * with a known remedy, not a failure worth a log line and an error page.
 */
class ThrottledRead extends Error {
    constructor(readonly retryAfterSeconds: number | null) {
        super('THROTTLED_READ');
        this.name = 'ThrottledRead';
    }
}

type FallbackValue<T> = T | (() => T);

interface BaseOptions<TFallback = never> {
    params?: QueryParams;
    next?: NextFetchRequestConfig;
    /**
     * HTTP statuses that represent an expected missing/forbidden resource and
     * should return `null` instead of reaching the route error boundary.
     *
     * Defaults to `[]`: 401 is deliberately NOT treated as "missing" - an
     * expired/invalid session should surface (error boundary / re-auth), not be
     * silently rendered as empty data. Opt in to nullable 403/404 explicitly.
     */
    nullableStatuses?: readonly number[];
    fallbackStatuses?: readonly number[];
    /**
     * Explicit value used for expected empty states, for example `[]` or an
     * empty paginated response object.
     */
    fallback?: FallbackValue<TFallback>;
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

const resolveFallback = <T>(fallback: FallbackValue<T>): T =>
    typeof fallback === 'function' ? (fallback as () => T)() : fallback;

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
                return resolveFallback(fallback);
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

/**
 * Fetch and validate a read-only backend endpoint with a Zod schema.
 *
 * Read strategy:
 * - use `queryRequired` for required page data that should reach the route
 *   error boundary on any failed response;
 * - use `query` with `nullableStatuses` for optional detail pages where 403 or
 *   404 means "resource is unavailable";
 * - use `query` with `fallback` and `fallbackStatuses` for intentional empty
 *   states such as optional lists or dashboard widgets;
 * - validation, unexpected HTTP and network errors are logged with the endpoint
 *   path and then rethrown instead of being silently converted to empty data.
 *
 * @example
 * // Required data: throws on 401/403/404/5xx and validation errors.
 * queryRequired(authApiPaths.me.format(), rawProfileSchema);
 *
 * @example
 * // Optional detail: returns `School | null` on expected missing access/data.
 * query(schoolsApiPaths.membership.format({ schoolSlug }), schoolSchema, {
 *     nullableStatuses: [401, 403, 404],
 * });
 *
 * @example
 * // Optional list: returns an empty response on expected missing access/data.
 * query(schoolsApiPaths.membershipLessons.format({ schoolSlug }), lessonsSchema, {
 *     params: { limit: 20, offset: 0 },
 *     fallback: { items: [], totalCount: 0 },
 *     fallbackStatuses: [401, 403, 404],
 * });
 */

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
        fallback: FallbackValue<z.output<S>>;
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
    options: BaseOptions<O> &
        Required<SelectOptions<S, O>> & { fallback: FallbackValue<O> },
): Promise<O>;

// Implementation.
export async function query<S extends z.ZodTypeAny, O>(
    path: string,
    schema: S,
    options: BaseOptions<z.output<S> | O> & SelectOptions<S, O> = {},
): Promise<z.output<S> | O | null> {
    return queryImpl(path, schema, options) as Promise<z.output<S> | O | null>;
}

/**
 * Like `query`, but a 403 comes back as the FORBIDDEN sentinel instead of
 * dissolving into null/empty; the screen then renders ForbiddenState (a
 * missing permission is not an empty state, DESIGN.md §6). 404 remains
 * available to `nullableStatuses`/`fallbackStatuses`; a 401 is deliberately
 * still left to throw.
 */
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
