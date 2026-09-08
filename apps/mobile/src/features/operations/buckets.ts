import { plural } from '@/lib/plural';

import { type InboxItem } from './api';

// The backend's own buckets in its own order, mirroring `OperationsInboxBucket`.
// The order is the point: an overdue item and a "later" one are two different
// amounts of trouble, and sorting by date would bury the first under the second.
const BUCKETS: { key: string; label: string }[] = [
    { key: 'OVERDUE', label: 'Przeterminowane' },
    { key: 'URGENT', label: 'Pilne' },
    { key: 'TODAY', label: 'Dziś' },
    { key: 'THIS_WEEK', label: 'W tym tygodniu' },
    { key: 'LATER', label: 'Później' },
];

export type BucketGroup = { key: string; label: string; items: InboxItem[] };

// `URGENT` is a real member of the backend's enum but no provider assigns it to
// an item, so a filter chip for it would always be empty. The web panel's own
// bucket order leaves it out for the same reason.
const FILTERABLE_BUCKETS = BUCKETS.filter((bucket) => bucket.key !== 'URGENT');

export type BucketFilterOption = { key: string; label: string; count: number };

// `byBucket` comes from the unfiltered set regardless of which bucket is
// selected, so a chip names how many items actually wait in it rather than how
// many happened to land on the fetched page.
export function buildBucketFilterOptions(
    byBucket: readonly { bucket: string; count: number }[],
): BucketFilterOption[] {
    return FILTERABLE_BUCKETS.map((bucket) => ({
        key: bucket.key,
        label: bucket.label,
        count:
            byBucket.find((entry) => entry.bucket === bucket.key)?.count ?? 0,
    }));
}

// Deliberately not `describeListTruncation` from `@/lib/listPage`: that
// helper's closing sentence points to the web panel, which is right for a flat
// list with no way to see more from the phone. Here a bucket chip is already on
// the screen, so sending the office to the panel would point past it.
export function describeHiddenBucketsNotice(
    shown: number,
    total: number,
): string | null {
    if (total <= shown) return null;

    const noun = plural(total, 'sprawy', 'sprawy', 'spraw');
    return `Widocznych ${shown} z ${total} ${noun}. Wybierz termin powyżej, aby zobaczyć resztę.`;
}

// A visible but empty "Przeterminowane" heading reads as a section that
// collapsed, not as good news; the absence of the heading is the good news.
export function groupByBucket(items: readonly InboxItem[]): BucketGroup[] {
    return BUCKETS.map((bucket) => ({
        key: bucket.key,
        label: bucket.label,
        items: items.filter((item) => item.bucket === bucket.key),
    })).filter((group) => group.items.length > 0);
}

// A row that goes nowhere is better than a row that goes to a blank screen, so
// an unknown subject type stays unlinked rather than guessing a route.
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

/** "Marka Model (numer rejestracyjny)", or without the parens when there is none. */
function describeVehicle(vehicle: NonNullable<InboxItem['vehicle']>): string {
    const name = [vehicle.brand, vehicle.model].filter(Boolean).join(' ');
    return vehicle.registrationNumber
        ? `${name} (${vehicle.registrationNumber})`
        : name;
}

// A vehicle-document item has neither a student nor an instructor, because a
// vehicle is not a person: its identity rides in `item.vehicle` instead.
// Without this, several vehicles expiring on the same date produce rows with an
// identical title and date that nothing here tells apart.
export function describeParties(item: InboxItem): string {
    return [
        item.student?.name,
        item.instructor?.name,
        item.vehicle && describeVehicle(item.vehicle),
    ]
        .filter((name): name is string => Boolean(name))
        .join(' · ');
}

// Buckets answer "how late is this"; queues answer "what kind of work is this".
// A secretary clearing paperwork does not want assignment items mixed in,
// however overdue they are. Event types are grouped rather than listed one by
// one: a queue the office recognises is "dokumenty", not five enum members.
export const QUEUES: { key: string; label: string; eventTypes: string[] }[] = [
    { key: 'all', label: 'Wszystko', eventTypes: [] },
    {
        key: 'assignment',
        label: 'Przypisania',
        eventTypes: [
            'STUDENT_WAITING_FOR_INSTRUCTOR',
            'STUDENT_WITHOUT_FIRST_LESSON',
            'INSTRUCTOR_PROPOSAL_PENDING',
        ],
    },
    {
        key: 'documents',
        label: 'Dokumenty',
        eventTypes: [
            'DOCUMENT_MISSING',
            'DOCUMENT_REVIEW_PENDING',
            'LESSON_DOCUMENTATION_MISSING',
            'LESSON_SIGNATURE_MISSING',
        ],
    },
    {
        key: 'lessons',
        label: 'Jazdy',
        eventTypes: [
            'LESSON_REQUIRES_SETTLEMENT',
            'LESSON_CHANGE_REQUESTED',
            'INSTRUCTOR_ABSENCE_AFFECTS_LESSONS',
        ],
    },
    { key: 'exams', label: 'Egzaminy', eventTypes: ['EXAM_UPCOMING'] },
    {
        // A vehicle's papers and an instructor's certificate expire the same
        // way: a date runs out on a document and the school stops being allowed
        // to teach with it. Different objects, one kind of work.
        key: 'expiring',
        label: 'Terminy',
        eventTypes: ['VEHICLE_DOCUMENT_EXPIRING', 'STAFF_CERTIFICATE_EXPIRING'],
    },
    { key: 'other', label: 'Inne', eventTypes: [] },
];

// "Inne" is the complement of this set rather than a list of types, so an event
// type the backend adds tomorrow appears under a kind filter instead of only
// under "Wszystko". A row nobody's filter shows does not exist as far as the
// person clearing the queue is concerned.
const CLAIMED_EVENT_TYPES = new Set(
    QUEUES.flatMap((queue) => queue.eventTypes),
);

export function filterByQueue(
    items: readonly InboxItem[],
    queueKey: string,
): InboxItem[] {
    const queue = QUEUES.find((entry) => entry.key === queueKey);
    // An unknown key shows everything rather than nothing: a filter that
    // silently empties the list reads as "no work", which is the one thing this
    // screen must not say falsely.
    if (!queue) return [...items];

    if (queue.key === 'other') {
        return items.filter((item) => !CLAIMED_EVENT_TYPES.has(item.eventType));
    }

    if (queue.eventTypes.length === 0) return [...items];
    return items.filter((item) => queue.eventTypes.includes(item.eventType));
}

// Only the stale instructor proposal qualifies: the row carries the whole
// decision and withdrawing is reversible. Accepting a document would be a
// judgement about a file nobody opened from here, and assigning an instructor
// needs a picker.
export function getQuickAction(item: InboxItem): 'cancel-proposal' | null {
    if (
        item.eventType === 'INSTRUCTOR_PROPOSAL_PENDING' &&
        item.enrollmentUuid
    ) {
        return 'cancel-proposal';
    }
    return null;
}
