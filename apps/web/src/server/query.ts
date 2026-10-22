import { redirect } from 'next/navigation';

import { z } from 'zod';

import { HttpError } from '@/lib/errors';

import { api } from './api';
import { CONSENT_PATH } from './legal-gate';
import type { Forbidden } from './query-access';
import { readRetryAfterSeconds, redirectToRateLimitNotice } from './rate-limit';
import {
    UNAUTHORIZED_STATUS,
    readQueryResponse,
    type ReadAnswer,
} from './read-query-response';
import { redirectToLogin } from './session-expired';
import type { QueryParams } from './url';

interface BaseOptions<TFallback = never> {
    params?: QueryParams;
    next?: NextFetchRequestConfig;
    // Statuses that mean "expected missing" and return `null`. Never 401, which redirects
    // to the login form above; a guard test keeps it out of both lists.
    nullableStatuses?: readonly number[];
    fallbackStatuses?: readonly number[];
    // The value an expected empty state returns, such as `[]`; for a 403 or a 404
    // unless `fallbackStatuses` names others.
    fallback?: TFallback;
}

interface SelectOptions<S extends z.ZodType, O> {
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
async function queryImpl<S extends z.ZodType, O>(
    path: string,
    schema: S,
    {
        params,
        next,
        ...reading
    }: BaseOptions<z.output<S> | O> &
        SelectOptions<S, O> &
        ForbiddenAwareOptions = {},
): Promise<z.output<S> | O | Forbidden | null> {
    let response: Response;
    let answer: ReadAnswer<z.output<S> | O>;
    try {
        response = await api.get(path, params, next);
        answer = await readQueryResponse(path, response, schema, reading);
    } catch (error) {
        logReadError(path, error);
        throw error;
    }

    // Outside the catch that logs read failures: each of these is a known answer
    // with a screen of its own, not a read that failed.
    switch (answer.kind) {
        case 'throttled':
            return redirectToRateLimitNotice(readRetryAfterSeconds(response));
        case 'pending-acceptance':
            return redirect(CONSENT_PATH);
        case 'session-expired':
            return redirectToLogin();
        case 'value':
            return answer.value;
        default: {
            const _exhaustive: never = answer;
            return _exhaustive;
        }
    }
}

// `queryRequired` for page data whose absence belongs in the error boundary,
// `query` with `nullableStatuses` for a detail whose 403 or 404 means gone,
// `query` with `fallback` for a list that may legitimately be empty.

// Overload 1: No `select` and no fallback.
export async function query<S extends z.ZodType>(
    path: string,
    schema: S,
    options?: BaseOptions,
): Promise<z.output<S> | null>;

// Overload 2: No `select`, explicit fallback.
export async function query<S extends z.ZodType>(
    path: string,
    schema: S,
    options: BaseOptions<z.output<S>> & {
        fallback: z.output<S>;
    },
): Promise<z.output<S>>;

// Overload 3: With `select`, no fallback.
export async function query<S extends z.ZodType, O>(
    path: string,
    schema: S,
    options: BaseOptions & Required<SelectOptions<S, O>>,
): Promise<O | null>;

// Overload 4: With `select`, explicit fallback.
export async function query<S extends z.ZodType, O>(
    path: string,
    schema: S,
    options: BaseOptions<O> & Required<SelectOptions<S, O>> & { fallback: O },
): Promise<O>;

// Implementation.
export async function query<S extends z.ZodType, O>(
    path: string,
    schema: S,
    options: BaseOptions<z.output<S> | O> & SelectOptions<S, O> = {},
): Promise<z.output<S> | O | null> {
    return queryImpl(path, schema, options) as Promise<z.output<S> | O | null>;
}

// A 403 comes back as the FORBIDDEN sentinel rather than dissolving into null,
// so the screen can render a refusal instead of an empty state. 404 stays with
// `nullableStatuses`, and 401 never gets this far: it redirects to the login form.
export async function queryOrForbidden<S extends z.ZodType>(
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
export async function queryRequired<S extends z.ZodType>(
    path: string,
    schema: S,
    options?: RequiredOptions,
): Promise<z.output<S>>;

// Overload 2: With `select` option.
export async function queryRequired<S extends z.ZodType, O>(
    path: string,
    schema: S,
    options: RequiredOptions & Required<SelectOptions<S, O>>,
): Promise<O>;

// Implementation.
export async function queryRequired<S extends z.ZodType, O>(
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
