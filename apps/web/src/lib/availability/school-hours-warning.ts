import type { WeeklyAvailability } from '@/lib/time';
import { isTimeHHmm, timeToMinutes } from '@/lib/time/utils';

import type { AvailabilityDateException } from './schemas';

export type SchoolHoursWarningKind = 'outside_hours' | 'closure' | 'closed_day';

export interface SchoolHoursWarning {
    kind: SchoolHoursWarningKind;
    note?: string;
}

// Shared warning copy - used by the lesson scheduling form, the lesson
// drag-and-drop dialog, and the instructor's extra-availability form, so the
// message stays consistent everywhere a term can open a day the school marks
// closed.
export const SCHOOL_HOURS_WARNING_COPY: Record<SchoolHoursWarningKind, string> =
    {
        outside_hours: 'Termin poza godzinami pracy szkoły.',
        closure: 'Szkoła zamknięta w tym czasie.',
        closed_day: 'Szkoła zwykle zamknięta tego dnia.',
    };

interface GetSchoolHoursWarningInput {
    weekly: WeeklyAvailability;
    exceptions: readonly AvailabilityDateException[];
    /** ISO date, e.g. "2026-07-06". */
    date: string;
    /** "HH:mm". */
    startTime: string;
    durationMinutes: number;
}

const DAY_KEYS = [
    'SUNDAY',
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
    'SATURDAY',
] as const;

// Date exceptions arrive as Date (UTC midnight from `new Date("YYYY-MM-DD")`);
// compare them by their calendar day.
const toIsoDate = (value: Date): string => value.toISOString().slice(0, 10);

interface Range {
    start: number;
    end: number;
}

/**
 * Non-blocking school-hours advisory. Mirrors the backend per-slot
 * containment rule: a term is "within hours" when a single available range
 * (weekly for that weekday, or a same-day extra-availability exception)
 * contains it, and no same-day closure overlaps it. Returns null when the
 * term is fine or when inputs are not yet valid.
 */
export const getSchoolHoursWarning = ({
    weekly,
    exceptions,
    date,
    startTime,
    durationMinutes,
}: GetSchoolHoursWarningInput): SchoolHoursWarning | null => {
    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !isTimeHHmm(startTime) ||
        !Number.isFinite(durationMinutes) ||
        durationMinutes <= 0
    ) {
        return null;
    }

    const start = timeToMinutes(startTime);
    const end = start + durationMinutes;

    const day = weekly[DAY_KEYS[new Date(`${date}T00:00:00`).getDay()]];
    const weeklyRanges: Range[] = day?.enabled
        ? day.ranges.map((range) => ({
              start: timeToMinutes(range.from),
              end: timeToMinutes(range.to),
          }))
        : [];

    const dayExceptions = exceptions.filter(
        (item) => toIsoDate(item.date) === date,
    );

    const closure = dayExceptions.find(
        (item) =>
            !item.isAvailable &&
            timeToMinutes(item.from) < end &&
            timeToMinutes(item.to) > start,
    );
    if (closure) {
        return closure.note
            ? { kind: 'closure', note: closure.note }
            : { kind: 'closure' };
    }

    const availableRanges: Range[] = [
        ...weeklyRanges,
        ...dayExceptions
            .filter((item) => item.isAvailable)
            .map((item) => ({
                start: timeToMinutes(item.from),
                end: timeToMinutes(item.to),
            })),
    ];

    const covered = availableRanges.some(
        (range) => range.start <= start && range.end >= end,
    );
    if (covered) {
        return null;
    }

    return {
        kind: availableRanges.length === 0 ? 'closed_day' : 'outside_hours',
    };
};
