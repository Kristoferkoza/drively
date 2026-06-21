import { addDays, format, startOfWeek } from 'date-fns';
import { pl } from 'date-fns/locale';

const DATE_PARTS_COUNT = 3;

export const parseCalendarDate = (value?: string): Date => {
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

export const formatCalendarDateParam = (date: Date): string =>
    format(date, 'yyyy-MM-dd');

export const getCalendarWeekStart = (date: Date): Date =>
    startOfWeek(date, { weekStartsOn: 1 });

export const getCalendarWeekDays = (date: Date): Date[] => {
    const weekStart = getCalendarWeekStart(date);
    return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
};

export const addCalendarDays = (date: Date, days: number): Date =>
    addDays(date, days);

export const formatCalendarDayLabel = (date: Date): string =>
    format(date, 'EEEE, d MMMM', { locale: pl });

export const formatCalendarDayHeader = (date: Date): string =>
    format(date, 'EEE d.MM', { locale: pl });

export const formatCalendarWeekRange = (days: readonly Date[]): string => {
    const [firstDay] = days;
    const lastDay = days.at(-1);

    if (!firstDay || !lastDay) return '';

    return `${format(firstDay, 'd MMM', { locale: pl })} - ${format(
        lastDay,
        'd MMM yyyy',
        { locale: pl },
    )}`;
};
