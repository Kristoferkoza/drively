import type { z } from 'zod';

import { HttpError } from '@/lib/errors';
import { TOO_MANY_REQUESTS_STATUS } from '@/lib/rate-limit-copy';

import { namesPendingLegalAcceptance } from './legal-gate';
import { FORBIDDEN, type Forbidden } from './query-access';

// What a read's response decides, free of `server-only` and `next/navigation` so
// every branch is tested; the redirects the answer names belong to `query.ts`.

export const UNAUTHORIZED_STATUS = 401;

const ERROR_PREVIEW_LENGTH = 500;

// What a `fallback` absorbs unless the call names its own: a refused or absent list reads as empty.
const EXPECTED_EMPTY_STATUSES: readonly number[] = [403, 404];

interface ReadOptions<S extends z.ZodType, O> {
    nullableStatuses?: readonly number[];
    fallbackStatuses?: readonly number[];
    forbiddenStatuses?: readonly number[];
    fallback?: z.output<S> | O;
    select?: (parsed: z.output<S>) => O;
}

export type ReadAnswer<T> =
    | { kind: 'value'; value: T | Forbidden | null }
    | { kind: 'throttled' }
    | { kind: 'pending-acceptance' }
    | { kind: 'session-expired' };

// The whole body, because a truncated one cannot be parsed, and a refusal that
// names a code has to be recognised before it can be shortened for a log.
const readErrorBody = async (response: Response): Promise<string> =>
    response.text().catch(() => '');

export const readQueryResponse = async <S extends z.ZodType, O>(
    path: string,
    response: Response,
    schema: S,
    {
        nullableStatuses = [],
        fallbackStatuses = EXPECTED_EMPTY_STATUSES,
        forbiddenStatuses = [],
        fallback,
        select,
    }: ReadOptions<S, O> = {},
): Promise<ReadAnswer<z.output<S> | O>> => {
    if (!response.ok) {
        if (response.status === TOO_MANY_REQUESTS_STATUS) {
            return { kind: 'throttled' };
        }

        const body = await readErrorBody(response);

        // Before every other reading of a refusal: an account owing an acceptance must reach the
        // consent screen, and a refusal or an empty state would hide the one action that fixes it.
        if (namesPendingLegalAcceptance(body)) {
            return { kind: 'pending-acceptance' };
        }

        // Before every fallback: no option list may turn a dead session into an empty list.
        if (response.status === UNAUTHORIZED_STATUS) {
            return { kind: 'session-expired' };
        }

        if (forbiddenStatuses.includes(response.status)) {
            return { kind: 'value', value: FORBIDDEN };
        }

        if (
            fallback !== undefined &&
            fallbackStatuses.includes(response.status)
        ) {
            return { kind: 'value', value: fallback };
        }

        if (nullableStatuses.includes(response.status)) {
            return { kind: 'value', value: null };
        }

        throw new HttpError(
            path,
            response.status,
            body.slice(0, ERROR_PREVIEW_LENGTH),
        );
    }

    const raw: unknown = await response.json();
    const parsed = schema.parse(raw);

    return { kind: 'value', value: select ? select(parsed) : parsed };
};
