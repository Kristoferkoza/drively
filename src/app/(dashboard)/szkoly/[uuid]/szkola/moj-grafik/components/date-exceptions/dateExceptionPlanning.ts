import type { AvailabilityDateException } from '@/lib/availability';
import { formatDate, formatIsoDate } from '@/lib/formatters/date';
import type { TimeRange, WeeklyAvailability } from '@/lib/time';
import type { DayOfWeek } from '@/lib/time/constants';
import { getDayAvailability, timeToMinutes } from '@/lib/time/utils';

import type { EditableAvailabilityDateException } from './dateExceptionHelpers';
import {
    normalizeDateException,
    sortDateExceptions,
} from './dateExceptionHelpers';

const MAX_DATE_RANGE_DAYS = 366;
const MINUTES_IN_HOUR = 60;

const dayOfWeekByJsDay: Record<number, DayOfWeek> = {
    0: 'SUNDAY',
    1: 'MONDAY',
    2: 'TUESDAY',
    3: 'WEDNESDAY',
    4: 'THURSDAY',
    5: 'FRIDAY',
    6: 'SATURDAY',
};

export interface PlannedDateExceptionSummary {
    uuid?: string;
    uuids: string[];
    date: string;
    dateTo?: string;
    from: string;
    to: string;
    note: string;
    daysCount: number;
}

export interface ExtraAvailabilityOverlapSummary {
    hasOverlap: boolean;
    originalHours: number;
    effectiveExtraHours: number;
    suggestedRanges: TimeRange[];
}

interface DateExceptionOverlapInput {
    exceptions: EditableAvailabilityDateException[];
    date: string;
    from: string;
    to: string;
    isAvailable: boolean;
}

const parseIsoDate = (value: string): Date | null => {
    const [yearValue, monthValue, dayValue] = value.split('-');
    const year = Number(yearValue);
    const month = Number(monthValue);
    const day = Number(dayValue);

    if (!yearValue || !monthValue || !dayValue) return null;
    if (
        !Number.isInteger(year) ||
        !Number.isInteger(month) ||
        !Number.isInteger(day)
    ) {
        return null;
    }

    const date = new Date(year, month - 1, day, 12, 0, 0, 0);
    if (date.getFullYear() !== year) return null;
    if (date.getMonth() !== month - 1) return null;
    if (date.getDate() !== day) return null;

    return date;
};

const addDays = (date: Date, days: number): Date => {
    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + days);
    return nextDate;
};

export const getDateRange = (startDate: string, endDate: string): string[] => {
    const start = parseIsoDate(startDate);
    const end = parseIsoDate(endDate);
    if (!start || !end) return [];
    if (start.getTime() > end.getTime()) return [];

    const dates: string[] = [];
    let current = start;

    while (current.getTime() <= end.getTime()) {
        dates.push(formatIsoDate(current));
        if (dates.length > MAX_DATE_RANGE_DAYS) return [];
        current = addDays(current, 1);
    }

    return dates;
};

export const getDateRangeLabel = (startDate: string, endDate: string) => {
    if (!startDate || !endDate) return 'Nie wybrano zakresu';
    if (startDate === endDate) return formatDate(startDate, { long: true });

    return `${formatDate(startDate, { long: true })} - ${formatDate(endDate, {
        long: true,
    })}`;
};

export const getDayOfWeekFromIsoDate = (date: string): DayOfWeek | null => {
    const parsedDate = parseIsoDate(date);
    if (!parsedDate) return null;

    return dayOfWeekByJsDay[parsedDate.getDay()] ?? null;
};

export const getWorkingDatesInRange = (
    weeklyAvailability: WeeklyAvailability,
    dates: string[],
) =>
    dates.filter((date) => {
        const day = getDayOfWeekFromIsoDate(date);
        if (!day) return false;

        return getDayAvailability(weeklyAvailability, day)?.enabled ?? false;
    });

export const getWeeklyRangesForDate = (
    weeklyAvailability: WeeklyAvailability,
    date: string,
): TimeRange[] => {
    const day = getDayOfWeekFromIsoDate(date);
    if (!day) return [];

    const availability = getDayAvailability(weeklyAvailability, day);
    if (!availability?.enabled) return [];

    return [...availability.ranges].sort(
        (first, second) =>
            timeToMinutes(first.from) - timeToMinutes(second.from),
    );
};

export const normalizeEditableDateExceptions = (
    exceptions: AvailabilityDateException[],
): EditableAvailabilityDateException[] =>
    sortDateExceptions(exceptions.map(normalizeDateException));

export const buildVacationDateExceptions = (
    dates: string[],
    note: string,
): EditableAvailabilityDateException[] =>
    dates.map((date) => ({
        date,
        from: '00:00',
        to: '23:59',
        isAvailable: false,
        note: note.trim() || 'Urlop',
    }));

export const buildExtraAvailabilityDateException = ({
    date,
    from,
    to,
    note,
}: {
    date: string;
    from: string;
    to: string;
    note: string;
}): EditableAvailabilityDateException => ({
    date,
    from,
    to,
    isAvailable: true,
    note: note.trim() || 'Dodatkowy termin',
});

export const buildExtraAvailabilityDateExceptions = ({
    date,
    ranges,
    note,
}: {
    date: string;
    ranges: TimeRange[];
    note: string;
}): EditableAvailabilityDateException[] =>
    ranges.map((range) =>
        buildExtraAvailabilityDateException({
            date,
            from: range.from,
            to: range.to,
            note,
        }),
    );

const getExceptionKey = (exception: EditableAvailabilityDateException) =>
    [
        exception.date,
        exception.from,
        exception.to,
        exception.isAvailable ? 'available' : 'unavailable',
        exception.note,
    ].join('|');

export const mergeDateExceptions = (
    currentExceptions: EditableAvailabilityDateException[],
    nextExceptions: EditableAvailabilityDateException[],
) => {
    const seenKeys = new Set<string>();
    const merged: EditableAvailabilityDateException[] = [];

    for (const exception of [...currentExceptions, ...nextExceptions]) {
        const key = getExceptionKey(exception);
        if (seenKeys.has(key)) continue;

        seenKeys.add(key);
        merged.push(exception);
    }

    return sortDateExceptions(merged);
};

export const removeDateExceptionsByUuid = (
    exceptions: EditableAvailabilityDateException[],
    removedUuids: string[],
): EditableAvailabilityDateException[] => {
    const removedUuidSet = new Set(removedUuids);

    return sortDateExceptions(
        exceptions.filter(
            (exception) =>
                !exception.uuid || !removedUuidSet.has(exception.uuid),
        ),
    );
};

export const buildDateExceptionsFormData = (
    schoolUuid: string,
    exceptions: EditableAvailabilityDateException[],
): FormData => {
    const formData = new FormData();
    formData.set('schoolUuid', schoolUuid);

    exceptions.forEach((exception, index) => {
        if (exception.uuid) {
            formData.set(`exceptions.${index}.uuid`, exception.uuid);
        }
        formData.set(`exceptions.${index}.date`, exception.date);
        formData.set(`exceptions.${index}.from`, exception.from);
        formData.set(`exceptions.${index}.to`, exception.to);
        formData.set(
            `exceptions.${index}.isAvailable`,
            exception.isAvailable ? 'true' : 'false',
        );
        formData.set(`exceptions.${index}.note`, exception.note);
    });

    return formData;
};

export const toPlannedDateExceptionSummary = (
    exceptions: EditableAvailabilityDateException[],
): PlannedDateExceptionSummary[] =>
    exceptions.map(({ uuid, date, from, to, note }) => ({
        ...(uuid ? { uuid } : {}),
        uuids: uuid ? [uuid] : [],
        date,
        from,
        to,
        note,
        daysCount: 1,
    }));

const isAllDayUnavailableException = (
    exception: EditableAvailabilityDateException,
) =>
    !exception.isAvailable &&
    exception.from === '00:00' &&
    exception.to === '23:59';

const getNextIsoDate = (date: string): string | null => {
    const parsedDate = parseIsoDate(date);
    if (!parsedDate) return null;

    return formatIsoDate(addDays(parsedDate, 1));
};

export const toGroupedVacationDateExceptionSummary = (
    exceptions: EditableAvailabilityDateException[],
): PlannedDateExceptionSummary[] => {
    const grouped: PlannedDateExceptionSummary[] = [];

    for (const exception of sortDateExceptions(exceptions)) {
        const [summary] = toPlannedDateExceptionSummary([exception]);
        const lastSummary = grouped.at(-1);
        const lastDate = lastSummary?.dateTo ?? lastSummary?.date;
        const canMerge =
            lastSummary &&
            isAllDayUnavailableException(exception) &&
            lastSummary.from === exception.from &&
            lastSummary.to === exception.to &&
            lastSummary.note === exception.note &&
            (lastDate ? getNextIsoDate(lastDate) === exception.date : false);

        if (!canMerge) {
            grouped.push(summary);
            continue;
        }

        lastSummary.dateTo = exception.date;
        lastSummary.daysCount += 1;
        lastSummary.uuids.push(...summary.uuids);
    }

    return grouped;
};

export const getHoursBetween = (from: string, to: string) =>
    Math.max(0, timeToMinutes(to) - timeToMinutes(from)) / MINUTES_IN_HOUR;

const rangesOverlap = (first: TimeRange, second: TimeRange) =>
    timeToMinutes(first.from) < timeToMinutes(second.to) &&
    timeToMinutes(second.from) < timeToMinutes(first.to);

export const getOverlappingDateExceptions = ({
    exceptions,
    date,
    from,
    to,
    isAvailable,
}: DateExceptionOverlapInput): EditableAvailabilityDateException[] =>
    exceptions.filter(
        (exception) =>
            exception.isAvailable === isAvailable &&
            exception.date === date &&
            rangesOverlap(exception, { from, to }),
    );

const toTimeRange = (fromMinutes: number, toMinutes: number): TimeRange => {
    const formatPart = (value: number) => value.toString().padStart(2, '0');
    const fromHours = Math.floor(fromMinutes / MINUTES_IN_HOUR);
    const fromRest = fromMinutes % MINUTES_IN_HOUR;
    const toHours = Math.floor(toMinutes / MINUTES_IN_HOUR);
    const toRest = toMinutes % MINUTES_IN_HOUR;

    return {
        from: `${formatPart(fromHours)}:${formatPart(fromRest)}`,
        to: `${formatPart(toHours)}:${formatPart(toRest)}`,
    };
};

export const getExtraAvailabilityOverlapSummary = ({
    from,
    to,
    weeklyRanges,
}: {
    from: string;
    to: string;
    weeklyRanges: TimeRange[];
}): ExtraAvailabilityOverlapSummary => {
    const start = timeToMinutes(from);
    const end = timeToMinutes(to);
    const originalHours = getHoursBetween(from, to);
    const remainingRanges: { from: number; to: number }[] = [
        { from: start, to: end },
    ];
    let hasOverlap = false;

    for (const weeklyRange of weeklyRanges) {
        const weeklyStart = timeToMinutes(weeklyRange.from);
        const weeklyEnd = timeToMinutes(weeklyRange.to);
        const nextRemainingRanges: { from: number; to: number }[] = [];

        for (const range of remainingRanges) {
            const overlapStart = Math.max(range.from, weeklyStart);
            const overlapEnd = Math.min(range.to, weeklyEnd);

            if (overlapStart >= overlapEnd) {
                nextRemainingRanges.push(range);
                continue;
            }

            hasOverlap = true;

            if (range.from < overlapStart) {
                nextRemainingRanges.push({
                    from: range.from,
                    to: overlapStart,
                });
            }

            if (overlapEnd < range.to) {
                nextRemainingRanges.push({ from: overlapEnd, to: range.to });
            }
        }

        remainingRanges.splice(
            0,
            remainingRanges.length,
            ...nextRemainingRanges,
        );
    }

    const suggestedRanges = remainingRanges
        .filter((range) => range.from < range.to)
        .map((range) => toTimeRange(range.from, range.to));
    const effectiveExtraHours = suggestedRanges.reduce(
        (total, range) => total + getHoursBetween(range.from, range.to),
        0,
    );

    return {
        hasOverlap,
        originalHours,
        effectiveExtraHours,
        suggestedRanges,
    };
};
