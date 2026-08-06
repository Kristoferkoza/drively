import { safeGet } from '@/utils/safeGet';

import {
    DAY_LABELS_PL,
    type DayLabelVariant,
    type DayOfWeek,
} from './constants';
import type { DayAvailability, TimeRange, WeeklyAvailability } from './schemas';

/** Strip the visual spacing a user may type around "HH:mm". */
export const normalizeTimeHHmmInput = (value: string) =>
    value.trim().replace(/\s/g, '');

// Anchored, with the hour and minute ranges in the pattern itself, so there is
// nothing left to check afterwards. `\d` is ASCII-only here (no `u` flag), which
// is what we want: Arabic-Indic and full-width digits are not clock input.
const HH_MM_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const isTimeHHmm = (value: string) => HH_MM_PATTERN.test(value);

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

/** Format time ranges for UI, e.g. "09:00 - 13:00, 15:00 - 18:00". */
const formatTimeRanges = (ranges: readonly TimeRange[]) =>
    ranges.map((range) => `${range.from} - ${range.to}`).join(', ');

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
