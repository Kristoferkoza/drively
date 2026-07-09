import { addDays, format, startOfWeek } from 'date-fns';
import { pl } from 'date-fns/locale';

const DATE_PARTS_COUNT = 3;

/**
 * Parses a `yyyy-MM-dd` URL parameter into a local Date.
 *
 * The function is intentionally defensive because calendar pages read this value
 * from search params. Invalid or missing values fall back to today instead of
 * breaking the whole page.
 */
export const parseScheduleCalendarDate = (value?: string): Date => {
    if (!value) return new Date();

    const parts = value.split('-').map(Number);
    if (parts.length !== DATE_PARTS_COUNT) return new Date();

    const [year, month, day] = parts;
    if (!year || !month || !day) return new Date();

    const date = new Date(year, month - 1, day);
    const isValid =
        date.getFullYear() === year &&
        date.getMonth() === month - 1 &&
        date.getDate() === day;

    return isValid ? date : new Date();
};

/** Formats a date for calendar URL parameters and API range parameters. */
export const formatScheduleCalendarDateParam = (date: Date): string =>
    format(date, 'yyyy-MM-dd');

/** Returns Monday for the week containing the provided date. */
export const getScheduleCalendarWeekStart = (date: Date): Date =>
    startOfWeek(date, { weekStartsOn: 1 });

/** Returns all seven days for the week containing the provided date. */
export const getScheduleCalendarWeekDays = (date: Date): Date[] => {
    const weekStart = getScheduleCalendarWeekStart(date);
    return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
};

/** Adds a relative number of days while preserving the local calendar date. */
export const addScheduleCalendarDays = (date: Date, days: number): Date =>
    addDays(date, days);

/** Formats the selected mobile day header in Polish. */
export const formatScheduleCalendarDayLabel = (date: Date): string =>
    format(date, 'EEEE, d MMMM', { locale: pl });

/** Formats the weekday part displayed in timeline column headers. */
export const formatScheduleCalendarWeekdayHeader = (date: Date): string =>
    format(date, 'EEE', { locale: pl });

/** Formats the day and month part displayed in timeline column headers. */
export const formatScheduleCalendarDayMonthHeader = (date: Date): string =>
    format(date, 'd.MM', { locale: pl });

/** Formats a compact desktop column header in Polish. */
export const formatScheduleCalendarDayHeader = (date: Date): string =>
    `${formatScheduleCalendarWeekdayHeader(
        date,
    )} ${formatScheduleCalendarDayMonthHeader(date)}`;

/** Formats a week range title for the desktop schedule grid. */
export const formatScheduleCalendarWeekRange = (
    days: readonly Date[],
): string => {
    const [firstDay] = days;
    const lastDay = days.at(-1);

    if (!firstDay || !lastDay) return '';

    return `${format(firstDay, 'd MMM', { locale: pl })} - ${format(
        lastDay,
        'd MMM yyyy',
        { locale: pl },
    )}`;
};
