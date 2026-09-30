import { addDays, format, startOfWeek } from 'date-fns';
import { pl } from 'date-fns/locale';

const DATE_PARTS_COUNT = 3;

/** Defensive because the value comes from search params: anything invalid falls back to today. */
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
const getScheduleCalendarWeekStart = (date: Date): Date =>
    startOfWeek(date, { weekStartsOn: 1 });

/** Returns all seven days for the week containing the provided date. */
const getScheduleCalendarWeekDays = (date: Date): Date[] => {
    const weekStart = getScheduleCalendarWeekStart(date);
    return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
};

/**
 * The week a calendar page shows for its `dzien` parameter: the chosen day, its
 * seven days and the range the page asks the API for.
 */
export const getScheduleCalendarWeek = (dayParam?: string) => {
    const selectedDay = parseScheduleCalendarDate(dayParam);
    const weekDays = getScheduleCalendarWeekDays(selectedDay);

    return {
        selectedDay,
        selectedDate: formatScheduleCalendarDateParam(selectedDay),
        weekDays,
        range: {
            dateFrom: formatScheduleCalendarDateParam(
                weekDays[0] ?? selectedDay,
            ),
            dateTo: formatScheduleCalendarDateParam(
                weekDays.at(-1) ?? selectedDay,
            ),
        },
    };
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
