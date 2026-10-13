import { plural } from '@/lib/plural';
import { schoolRoutes } from '@/lib/routes';

import { type InboxItem } from './api';

// The backend's own buckets in its own order, mirroring `OperationsInboxBucket`.
// The order is the point: an overdue item and a "later" one are two different
// amounts of trouble, and sorting by date would bury the first under the second.
const BUCKETS: { key: string; label: string }[] = [
    { key: 'OVERDUE', label: 'Przeterminowane' },
    { key: 'TODAY', label: 'Dziś' },
    { key: 'THIS_WEEK', label: 'W tym tygodniu' },
    { key: 'LATER', label: 'Później' },
];

export type BucketGroup = {
    key: string;
    label: string;
    items: InboxItem[];
    heading: string;
};

export type BucketFilterOption = { key: string; label: string; count: number };

// `byBucket` comes from the unfiltered set regardless of which bucket is
// selected, so a chip names how many items actually wait in it rather than how
// many happened to land on the fetched page.
export function buildBucketFilterOptions(
    byBucket: readonly { bucket: string; count: number }[],
): BucketFilterOption[] {
    return BUCKETS.map((bucket) => ({
        key: bucket.key,
        label: bucket.label,
        count:
            byBucket.find((entry) => entry.bucket === bucket.key)?.count ?? 0,
    }));
}

// Deliberately not `describeListTruncation`: that helper's closing sentence points
// to the web panel, which is right for a flat list with no way to see more. Here a
// bucket chip is already on screen, so sending the office to the panel points past it.
export function describeHiddenBucketsNotice(
    shown: number,
    total: number,
): string | null {
    if (total <= shown) return null;

    const noun = plural(total, 'sprawy', 'sprawy', 'spraw');
    return `Widocznych ${shown} z ${total} ${noun}. Wybierz termin powyżej, aby zobaczyć resztę.`;
}

// An empty heading reads as a collapsed section; its absence is the good news.
// A heading names the backend's bucket total, which counts past the fetched page;
// the kind filter runs on this page alone, so a short page says "co najmniej".
export function groupByBucket(
    items: readonly InboxItem[],
    totalByBucket: readonly { bucket: string; count: number }[],
    queue: string,
): BucketGroup[] {
    return BUCKETS.map((bucket) => {
        const onPage = items.filter((item) => item.bucket === bucket.key);
        const shown = filterByQueue(onPage, queue);
        const total =
            totalByBucket.find((entry) => entry.bucket === bucket.key)?.count ??
            onPage.length;
        const count =
            queue === 'all'
                ? String(total)
                : onPage.length < total
                  ? `co najmniej ${shown.length}`
                  : String(shown.length);

        return {
            key: bucket.key,
            label: bucket.label,
            items: shown,
            heading: `${bucket.label} (${count})`,
        };
    }).filter((group) => group.items.length > 0);
}

const studentHref = (uuid: string | null) =>
    uuid ? schoolRoutes.student.format({ uuid }) : null;

// Keyed by event type like the web panel: a subject type cannot tell a lesson to settle
// from one whose correction waits in its documentation. `null` means no screen here;
// buckets.test.ts pins the keys to the backend's inbox registry.
export const ITEM_ROUTES: Record<
    string,
    ((item: InboxItem) => string | null) | null
> = {
    STUDENT_WAITING_FOR_INSTRUCTOR: (item) => studentHref(item.subjectUuid),
    STUDENT_WITHOUT_FIRST_LESSON: (item) => studentHref(item.subjectUuid),
    STUDENT_MEDICAL_CERTIFICATE_EXPIRING: (item) =>
        studentHref(item.subjectUuid),
    // The subject is the proposal, which has no screen; the learner deciding on it does.
    INSTRUCTOR_PROPOSAL_PENDING: (item) => studentHref(item.enrollmentUuid),
    LESSON_REQUIRES_SETTLEMENT: (item) =>
        schoolRoutes.lesson.format({ uuid: item.subjectUuid }),
    LESSON_AMENDMENT_PENDING: (item) =>
        schoolRoutes.documentation.format({ uuid: item.subjectUuid }),
    // The subject is the official entry, not the lesson the documentation screen takes.
    LESSON_DOCUMENTATION_MISSING: () =>
        schoolRoutes.overdueDocumentation.format(),
    LESSON_SIGNATURE_MISSING: () => schoolRoutes.overdueDocumentation.format(),
    VEHICLE_DOCUMENT_EXPIRING: (item) =>
        schoolRoutes.vehicle.format({ uuid: item.subjectUuid }),
    STAFF_CERTIFICATE_EXPIRING: (item) =>
        schoolRoutes.staffMember.format({ uuid: item.subjectUuid }),
    EXAM_UPCOMING: null,
    SERVICE_ORDER_AWAITING_FULFILLMENT: null,
    STAFF_JOIN_REQUEST_PENDING: null,
    // The app has no instalment schedule to open.
    PAYMENT_OVERDUE: null,
};

// A row that goes nowhere is better than a row that goes to a blank screen, so
// an unknown event type stays unlinked rather than guessing a route.
export function getItemHref(item: InboxItem): string | null {
    if (!item.subjectUuid || !Object.hasOwn(ITEM_ROUTES, item.eventType)) {
        return null;
    }
    return ITEM_ROUTES[item.eventType]?.(item) ?? null;
}

/** "Marka Model (numer rejestracyjny)", or without the parens when there is none. */
function describeVehicle(vehicle: NonNullable<InboxItem['vehicle']>): string {
    const name = [vehicle.brand, vehicle.model].filter(Boolean).join(' ');
    return vehicle.registrationNumber
        ? `${name} (${vehicle.registrationNumber})`
        : name;
}

// A vehicle-document item has neither a student nor an instructor, because a vehicle
// is not a person: its identity rides in `item.vehicle`. Without this, several
// vehicles expiring on one date produce rows nothing tells apart.
export function describeParties(item: InboxItem): string {
    return [
        item.student?.name,
        item.instructor?.name,
        item.vehicle && describeVehicle(item.vehicle),
    ]
        .filter((name): name is string => Boolean(name))
        .join(' · ');
}

// Buckets answer how late something is; queues answer what kind of work it is. Event
// types are grouped rather than listed one by one: a queue the office recognises is
// paperwork, not five enum members.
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
            'LESSON_AMENDMENT_PENDING',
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

// The other queue is the complement of this set rather than a list of types, so an
// event type added tomorrow appears under a kind filter. A row nobody's filter shows
// does not exist as far as the person clearing the queue is concerned.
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

// Only the stale instructor proposal qualifies: the row carries the whole decision
// and withdrawing is reversible. Accepting a document would be a judgement about a
// file nobody opened from here, and assigning an instructor needs a picker.
export function getQuickAction(item: InboxItem): 'cancel-proposal' | null {
    if (
        item.eventType === 'INSTRUCTOR_PROPOSAL_PENDING' &&
        item.enrollmentUuid
    ) {
        return 'cancel-proposal';
    }
    return null;
}
