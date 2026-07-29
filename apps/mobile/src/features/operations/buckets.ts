import { type InboxItem } from './api';

/**
 * The backend's own buckets, in its own order.
 *
 * Mirrors `OperationsInboxBucket`. The order is the point: an overdue item and
 * a "later" one are not two entries in one list, they are two different amounts
 * of trouble, and sorting by date would bury the first under the second.
 */
export const BUCKETS: { key: string; label: string }[] = [
    { key: 'OVERDUE', label: 'Przeterminowane' },
    { key: 'URGENT', label: 'Pilne' },
    { key: 'TODAY', label: 'Dziś' },
    { key: 'THIS_WEEK', label: 'W tym tygodniu' },
    { key: 'LATER', label: 'Później' },
];

export function getBucketLabel(bucket: string): string {
    return BUCKETS.find((entry) => entry.key === bucket)?.label ?? bucket;
}

export type BucketGroup = { key: string; label: string; items: InboxItem[] };

/**
 * Items grouped into their buckets, worst first, empty buckets dropped.
 *
 * A visible but empty "Przeterminowane" heading reads as a section that
 * collapsed, not as good news; the absence of the heading is the good news.
 */
export function groupByBucket(items: readonly InboxItem[]): BucketGroup[] {
    return BUCKETS.map((bucket) => ({
        key: bucket.key,
        label: bucket.label,
        items: items.filter((item) => item.bucket === bucket.key),
    })).filter((group) => group.items.length > 0);
}

/**
 * Where tapping an item leads, or null when this build has no screen for it.
 *
 * A row that goes nowhere is better than a row that goes to a blank screen, so
 * the unknown subject types stay unlinked rather than guessing a route.
 */
export function getItemHref(item: InboxItem): string | null {
    if (item.subjectType === 'enrollment' && item.subjectUuid) {
        return `/szkola/kursant/${item.subjectUuid}`;
    }
    if (item.subjectType === 'lesson' && item.subjectUuid) {
        return `/szkola/jazda/${item.subjectUuid}`;
    }
    if (item.subjectType === 'vehicle' && item.subjectUuid) {
        return `/szkola/pojazdy/${item.subjectUuid}`;
    }
    return null;
}

/** "Kursant · Instruktor" for the line under the title, without empty pieces. */
export function describeParties(item: InboxItem): string {
    return [item.student?.name, item.instructor?.name]
        .filter((name): name is string => Boolean(name))
        .join(' · ');
}
