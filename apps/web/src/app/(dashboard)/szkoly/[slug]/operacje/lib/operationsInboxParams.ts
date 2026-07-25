import type { QueryParams } from '@/server';

import { OPERATIONS_INBOX_BUCKET_ORDER } from './operationsInboxSchemas';

export interface OperationsInboxParams {
    /** Kubełek czasu (`OVERDUE`/`TODAY`/`THIS_WEEK`/`LATER`) albo brak = każdy. */
    bucket?: string;
    /** `true` = tylko sprawy pilne (przeterminowane lub z terminem w 24h). */
    urgent?: boolean;
    limit?: number;
    offset?: number;
}

export const OPERATIONS_INBOX_URGENT_FILTER_VALUE = 'pilne';

/**
 * Skrzynka jest filtrowana z polskiego URL-a (`termin`, `priorytet`), a backend
 * czyta angielskie `bucket`/`urgent`
 * (docs/development/language-convention.md, „Kontrakt API").
 *
 * Nieznana wartość z URL-a jest odrzucana **tutaj**, a nie wysyłana dalej:
 * backend odpowiedziałby na nią 400, czyli ręcznie zepsuty adres wywaliłby
 * stronę zamiast pokazać pełną listę.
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
