import { format } from 'date-fns';
import { pl } from 'date-fns/locale';

const DAYS_PER_WEEK = 7;

const pad = (value: number): string => String(value).padStart(2, '0');

/** Parses a `yyyy-MM-dd` string into a local `Date` (no timezone shift). */
export const parseIsoDate = (value: string): Date => {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
};

/** Formats a local `Date` back into a `yyyy-MM-dd` string. */
export const formatIsoDate = (date: Date): string =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/**
 * Shifts an ISO `weekStart` date by a number of whole weeks, used by the
 * previous/next week navigation controls.
 */
export const shiftWeekStart = (weekStartIso: string, weeks: number): string => {
    const date = parseIsoDate(weekStartIso);
    date.setDate(date.getDate() + weeks * DAYS_PER_WEEK);
    return formatIsoDate(date);
};

/** Formats the Monday-Sunday range shown in the workload page header. */
export const formatWeekRangeLabel = (
    weekStartIso: string,
    weekEndIso: string,
): string => {
    const start = parseIsoDate(weekStartIso);
    const end = parseIsoDate(weekEndIso);

    return `${format(start, 'd MMM', { locale: pl })} - ${format(
        end,
        'd MMM yyyy',
        { locale: pl },
    )}`;
};
