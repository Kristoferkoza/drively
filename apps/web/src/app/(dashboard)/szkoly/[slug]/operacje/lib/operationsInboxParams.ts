import type { QueryParams } from '@/server';

import { OPERATIONS_INBOX_BUCKET_ORDER } from './operationsInboxSchemas';

export interface OperationsInboxParams {
    /** Time bucket (`OVERDUE`/`TODAY`/`THIS_WEEK`/`LATER`); absent = any. */
    bucket?: string;
    /** `true` = urgent cases only (overdue or due within 24h). */
    urgent?: boolean;
    limit?: number;
    offset?: number;
}

export const OPERATIONS_INBOX_URGENT_FILTER_VALUE = 'pilne';

/**
 * The inbox is filtered from a Polish URL (`termin`, `priorytet`) while the
 * backend reads English `bucket`/`urgent`
 * (docs/development/language-convention.md, "The API contract").
 *
 * An unknown URL value is rejected **here** rather than forwarded: the backend
 * answers 400 for it, so a hand-broken address would blow up the page instead
 * of showing the full list.
 */
export const buildOperationsInboxParams = (
    params: OperationsInboxParams,
): QueryParams => ({
    bucket: params.bucket,
    urgent: params.urgent ? 'true' : undefined,
    limit: params.limit,
    offset: params.offset,
});

export const parseOperationsInboxBucketFilter = (
    value: string | null | undefined,
): string | undefined => {
    if (!value) return undefined;
    const bucket = value.toUpperCase();
    return OPERATIONS_INBOX_BUCKET_ORDER.includes(bucket) ? bucket : undefined;
};

export const parseOperationsInboxUrgentFilter = (
    value: string | null | undefined,
): boolean => value === OPERATIONS_INBOX_URGENT_FILTER_VALUE;
