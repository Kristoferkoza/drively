import type { QueryParams } from '@/server';

import { OPERATIONS_INBOX_BUCKET_ORDER } from './schemas';

export interface OperationsInboxParams {
    /** Time bucket (`OVERDUE`/`TODAY`/`THIS_WEEK`/`LATER`); absent = any. */
    bucket?: string;
    /** `true` = urgent cases only (overdue or due within 24h). */
    urgent?: boolean;
    limit?: number;
    offset?: number;
}

export const OPERATIONS_INBOX_URGENT_FILTER_VALUE = 'pilne';

// Hundreds of cases at ten a page was paging rather than reading.
export const OPERATIONS_INBOX_PAGE_SIZE = 50;

// The inbox is filtered from a Polish URL while the backend reads English params.
// An unknown value is rejected here rather than forwarded: the backend answers
// 400, so a hand-broken address would blow up the page.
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

const DAY_MS = 24 * 60 * 60 * 1000;

// The bucket follows the reminder, so beside "Dzisiaj" a case has to say which day's
// lesson it is and how long past its deadline, or it reads as today's lesson.
export const getDocumentationCaseTiming = (
    item: { stateSince: Date | null; dueAt: Date | null },
    now: Date,
): { lessonDay: Date | null; daysLate: number } => ({
    lessonDay: item.stateSince,
    daysLate:
        item.dueAt && item.dueAt < now
            ? Math.floor((now.getTime() - item.dueAt.getTime()) / DAY_MS)
            : 0,
});
