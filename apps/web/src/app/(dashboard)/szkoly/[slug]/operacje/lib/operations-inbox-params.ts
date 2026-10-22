import type { QueryParams } from '@/server';
import { formatCountPl } from '@/utils/pluralize-pl';

import {
    OPERATIONS_INBOX_EVENT_TYPES,
    getOperationsInboxEvent,
} from './operations-inbox-events';
import { OPERATIONS_INBOX_BUCKET_ORDER } from './schemas';
import type { OperationsInboxItem } from './schemas';

export interface OperationsInboxParams {
    /** Time bucket (`OVERDUE`/`TODAY`/`THIS_WEEK`/`LATER`); absent = any. */
    bucket?: string;
    /** Kind of case (`PAYMENT_OVERDUE`, ...); absent = any. */
    eventType?: string;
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
    eventType: params.eventType,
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

export const parseOperationsInboxEventTypeFilter = (
    value: string | null | undefined,
): string | undefined => {
    if (!value) return undefined;
    const eventType = value.toUpperCase();
    return OPERATIONS_INBOX_EVENT_TYPES.includes(eventType)
        ? eventType
        : undefined;
};

export const parseOperationsInboxUrgentFilter = (
    value: string | null | undefined,
): boolean => value === OPERATIONS_INBOX_URGENT_FILTER_VALUE;

const DAY_MS = 24 * 60 * 60 * 1000;

// The case's date is the day the student started, so its hour and deadline say less than the wait.
/** "Czeka od N dni" for a student waiting for an instructor, null for any other row. */
export const getOperationsInboxWaitingLabel = (
    item: Pick<OperationsInboxItem, 'eventType' | 'stateSince'>,
    now: Date,
): string | null => {
    if (
        item.eventType !== 'STUDENT_WAITING_FOR_INSTRUCTOR' ||
        !item.stateSince ||
        item.stateSince > now
    ) {
        return null;
    }
    const days = Math.floor(
        (now.getTime() - item.stateSince.getTime()) / DAY_MS,
    );
    return days === 0
        ? 'Czeka od dzisiaj'
        : `Czeka od ${formatCountPl(days, { one: 'dnia', few: 'dni', many: 'dni' })}`;
};

// The owner is usually the instructor teaching the student, named once rather than twice.
export const getOperationsInboxPeopleLabels = (
    item: Pick<
        OperationsInboxItem,
        'eventType' | 'student' | 'instructor' | 'owner' | 'vehicle'
    >,
): string[] => {
    const { student, instructor, owner, vehicle } = item;
    // A vehicle-document item has no student, instructor or owner (it is not
    // a person's row), so without this a school with several vehicles due on
    // the same date sees identical, indistinguishable rows.
    const vehicleLabel = vehicle
        ? [vehicle.brand, vehicle.model].filter(Boolean).join(' ') +
          (vehicle.registrationNumber ? ` (${vehicle.registrationNumber})` : '')
        : null;
    const instructorRole =
        getOperationsInboxEvent(item.eventType).instructorLabel ?? 'Instruktor';
    // Despite its name, the owner's `membershipUuid` is the user's uuid, as the person's `uuid` is.
    const ownerIsInstructor =
        owner !== null &&
        instructor !== null &&
        owner.membershipUuid === instructor.uuid;

    return [
        student && `Kursant: ${student.name}`,
        instructor && `${instructorRole}: ${instructor.name}`,
        owner && !ownerIsInstructor && `Odpowiedzialny: ${owner.name}`,
        vehicleLabel && `Pojazd: ${vehicleLabel}`,
    ].filter((label): label is string => Boolean(label));
};

// The bucket follows the reminder, so beside "Dzisiaj" a case has to say which day's
// lesson it is and how long past its deadline, or it reads as today's lesson.
/** Whole days past the deadline, 0 before it or without one. */
export const getDaysPastDue = (dueAt: Date | null, now: Date): number =>
    dueAt && dueAt < now
        ? Math.floor((now.getTime() - dueAt.getTime()) / DAY_MS)
        : 0;

// The deadline is the backend's handling time; the client keeps no threshold of its own.
export const isPastDue = (dueAt: Date | null, now: Date): boolean =>
    dueAt !== null && dueAt < now;

/** "Po terminie" and "Dzisiaj" already say it, and the row counts the days late. */
export const showsUrgentBadge = (
    item: Pick<OperationsInboxItem, 'urgent' | 'bucket'>,
): boolean =>
    item.urgent && item.bucket !== 'OVERDUE' && item.bucket !== 'TODAY';
