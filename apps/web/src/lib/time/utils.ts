import { safeGet } from '@/utils/safeGet';

import {
    DAY_LABELS_PL,
    WEEKDAYS,
    type DayLabelVariant,
    type DayOfWeek,
} from './constants';
import type { DayAvailability, TimeRange, WeeklyAvailability } from './schemas';

/**
 * Validate "HH:mm" without regex (security-friendly).
 */
export const normalizeTimeHHmmInput = (value: string) =>
    value.trim().replace(/\s/g, '');

export const isTimeHHmm = (s: string) => {
    if (s.length !== 5) return false;

    const c0 = s.charCodeAt(0);
    const c1 = s.charCodeAt(1);
    const c2 = s.charCodeAt(2);
    const c3 = s.charCodeAt(3);
    const c4 = s.charCodeAt(4);

    const isDigit = (c: number) => c >= 48 && c <= 57;

    // "HH:mm" => [0-9][0-9]:[0-9][0-9]
    if (
        !isDigit(c0) ||
        !isDigit(c1) ||
        c2 !== 58 ||
        !isDigit(c3) ||
        !isDigit(c4)
    ) {
        return false;
    }

    const hh = (c0 - 48) * 10 + (c1 - 48);
    const mm = (c3 - 48) * 10 + (c4 - 48);

    if (hh < 0 || hh > 23) return false;
    if (mm < 0 || mm > 59) return false;

    return true;
};

/**
 * Convert validated "HH:mm" to minutes since midnight.
 */
export const timeToMinutes = (t: string) => {
    const hh = (t.charCodeAt(0) - 48) * 10 + (t.charCodeAt(1) - 48);
    const mm = (t.charCodeAt(3) - 48) * 10 + (t.charCodeAt(4) - 48);
    return hh * 60 + mm;
};

/**
 * Check whether sorted time ranges overlap.
 * NOTE: Avoids arr[i] indexing to satisfy strict security scanners.
 */
export const hasOverlapsInSortedRanges = <T>(
    sorted: readonly T[],
    getFrom: (v: T) => string,
    getTo: (v: T) => string,
) => {
    const [first, ...rest] = sorted;
    if (!first) return false;

    let prevEnd = timeToMinutes(getTo(first));
    for (const item of rest) {
        const nextStart = timeToMinutes(getFrom(item));
        if (prevEnd > nextStart) return true;
        prevEnd = timeToMinutes(getTo(item));
    }
    return false;
};

/**
 * Get a localized label for a day of week.
 */
export const getDayLabel = (
    day: DayOfWeek,
    variant: DayLabelVariant = 'full',
) => {
    const labels = safeGet(DAY_LABELS_PL, day);
    if (!labels) return day;

    return variant === 'short' ? labels.short : labels.full;
};

export type DayOption = { value: DayOfWeek; label: string };

/**
 * Build options for selects / filters.
 */
export const getDayOptions = (
    variant: DayLabelVariant = 'full',
): DayOption[] => {
    const result: DayOption[] = [];
    for (const day of WEEKDAYS) {
        result.push({ value: day, label: getDayLabel(day, variant) });
    }
    return result;
};

/**
 * Format time ranges for UI, e.g. "09:00-13:00, 15:00-18:00".
 * Avoids array indexing to satisfy strict security scanners.
 */
export const formatTimeRanges = (ranges: readonly TimeRange[]) => {
    const parts: string[] = [];
    for (const r of ranges) {
        parts.push(`${r.from} - ${r.to}`);
    }
    return parts.join(', ');
};

/**
 * Format a day availability for UI. Returns a closed label if not enabled.
 */
export const formatDayAvailability = (
    day: DayAvailability,
    closedLabel = 'Zamknięte',
) => {
    if (!day.enabled) return closedLabel;
    if (day.ranges.length === 0) return closedLabel; // defensive
    return formatTimeRanges(day.ranges);
};

/**
 * Safe helper to read a day's availability without direct obj[key] access.
 */
export const getDayAvailability = (week: WeeklyAvailability, day: DayOfWeek) =>
    safeGet(week, day);

/**
 * Example: iterate days safely (no direct dynamic indexing).
 */
export const listEnabledDays = (week: WeeklyAvailability) =>
    WEEKDAYS.filter((day) => getDayAvailability(week, day)?.enabled ?? false);
