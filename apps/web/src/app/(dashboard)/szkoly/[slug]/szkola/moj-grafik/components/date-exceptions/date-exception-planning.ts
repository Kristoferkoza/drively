import type { AvailabilityDateException } from '@/lib/availability';
import { formatDate } from '@/lib/formatters/date';
import type { TimeRange, WeeklyAvailability } from '@/lib/time';
import type { DayOfWeek } from '@/lib/time/constants';
import {
    addDaysToIsoDate,
    getIsoDateRange,
    toUtcDate,
} from '@/lib/time/iso-date';
import { getDayAvailability, timeToMinutes } from '@/lib/time/utils';

import type { EditableAvailabilityDateException } from './date-exception-helpers';
import {
    normalizeDateException,
    sortDateExceptions,
} from './date-exception-helpers';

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

interface DateExceptionOverlapInput {
    exceptions: EditableAvailabilityDateException[];
    date: string;
    from: string;
    to: string;
    isAvailable: boolean;
}

// The cap is checked before the days are listed, so a typed year 9999 does not build millions.
export const getDateRange = (startDate: string, endDate: string): string[] =>
    endDate > addDaysToIsoDate(startDate, MAX_DATE_RANGE_DAYS - 1)
        ? []
        : getIsoDateRange(startDate, endDate);

export const getDateRangeLabel = (startDate: string, endDate: string) => {
    if (!startDate || !endDate) return 'Nie wybrano zakresu';
    if (startDate === endDate) return formatDate(startDate, { long: true });

    return `${formatDate(startDate, { long: true })} - ${formatDate(endDate, {
        long: true,
    })}`;
};

const getDayOfWeekFromIsoDate = (date: string): DayOfWeek | null => {
    const parsedDate = toUtcDate(date);
    if (!parsedDate) return null;

    return dayOfWeekByJsDay[parsedDate.getUTCDay()] ?? null;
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
    schoolSlug: string,
    exceptions: EditableAvailabilityDateException[],
): FormData => {
    const formData = new FormData();
    formData.set('schoolSlug', schoolSlug);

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

export const toGroupedVacationDateExceptionSummary = (
    exceptions: EditableAvailabilityDateException[],
): PlannedDateExceptionSummary[] => {
    const grouped: PlannedDateExceptionSummary[] = [];

    for (const exception of sortDateExceptions(exceptions)) {
        const [summary] = toPlannedDateExceptionSummary([exception]);
        if (!summary) continue;
        const lastSummary = grouped.at(-1);
        const lastDate = lastSummary?.dateTo ?? lastSummary?.date;
        const canMerge =
            lastSummary &&
            isAllDayUnavailableException(exception) &&
            lastSummary.from === exception.from &&
            lastSummary.to === exception.to &&
            lastSummary.note === exception.note &&
            (lastDate
                ? addDaysToIsoDate(lastDate, 1) === exception.date
                : false);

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
