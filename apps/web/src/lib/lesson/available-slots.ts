import { formatDate, formatDay } from '@/lib/formatters/date';
import { formatCountPl } from '@/utils/pluralize-pl';

import type { LessonAvailableSlotDay } from './schemas';

const LESSON_SLOT_LOOKAHEAD_DAYS = 7;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const isIsoDateString = (value: unknown): value is string =>
    typeof value === 'string' && ISO_DATE_PATTERN.test(value);

export const toUtcDate = (value: string): Date | null => {
    if (!isIsoDateString(value)) return null;

    const [year = 0, month = 0, day = 0] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        return null;
    }

    return date;
};

const toIsoDate = (date: Date): string => date.toISOString().slice(0, 10);

export const addDaysToIsoDate = (value: string, days: number): string => {
    const date = toUtcDate(value);
    if (!date) return value;

    date.setUTCDate(date.getUTCDate() + days);
    return toIsoDate(date);
};

export const getLessonSlotsDateTo = (
    dateFrom: string,
    daysCount = LESSON_SLOT_LOOKAHEAD_DAYS,
): string => addDaysToIsoDate(dateFrom, Math.max(daysCount, 1) - 1);

export const getIsoDateRange = (dateFrom: string, dateTo: string): string[] => {
    const startDate = toUtcDate(dateFrom);
    const endDate = toUtcDate(dateTo);
    if (!startDate || !endDate || startDate > endDate) return [];

    const dates: string[] = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
        dates.push(toIsoDate(currentDate));
        currentDate.setUTCDate(currentDate.getUTCDate() + 1);
    }

    return dates;
};

export const getIsoWeekday = (value: string): number => {
    const date = toUtcDate(value);
    if (!date) return 0;

    return date.getUTCDay();
};

export const countLessonAvailableSlots = (
    days: LessonAvailableSlotDay[],
): number => days.reduce((total, day) => total + day.slots.length, 0);

export const formatLessonSlotsCount = (count: number): string =>
    formatCountPl(count, {
        one: 'wolny termin',
        few: 'wolne terminy',
        many: 'wolnych terminów',
    });

export const formatLessonSlotDayLabel = (date: string): string =>
    `${formatDay(date)}, ${formatDate(date)}`;

export const getVisibleLessonAvailableSlotDays = (
    days: LessonAvailableSlotDay[],
    selectedDate: string,
): LessonAvailableSlotDay[] => {
    const selectedDay = days.find((day) => day.date === selectedDate);
    const daysWithSlots = days.filter(
        (day) => day.date !== selectedDate && day.slots.length > 0,
    );

    return selectedDay ? [selectedDay, ...daysWithSlots] : daysWithSlots;
};

export const getLessonAvailableSlotsMessage = (
    days: LessonAvailableSlotDay[],
    durationMinutes: number,
    selectedDate: string,
): string => {
    const totalSlots = countLessonAvailableSlots(days);
    if (totalSlots === 0) {
        return `Brak wolnych godzin w najbliższych ${LESSON_SLOT_LOOKAHEAD_DAYS} dniach. Możesz zmienić datę, instruktora albo wpisać godzinę ręcznie.`;
    }

    const selectedDaySlots =
        days.find((day) => day.date === selectedDate)?.slots.length ?? 0;

    if (selectedDaySlots > 0) {
        return `W wybranym dniu znaleziono ${formatLessonSlotsCount(selectedDaySlots)} dla jazdy ${durationMinutes} min. Pokazuję też najbliższe dni z wolnymi godzinami.`;
    }

    const firstAvailableDay = days.find((day) => day.slots.length > 0);
    if (firstAvailableDay) {
        return `W wybranym dniu nie ma wolnych godzin. Najbliższy wolny termin: ${formatLessonSlotDayLabel(firstAvailableDay.date)}.`;
    }

    return `Znaleziono ${formatLessonSlotsCount(totalSlots)} dla jazdy ${durationMinutes} min.`;
};

/** Why a day of the free-hours picker offers nothing, as the backend decided it. */
export const describeEmptySlotDay = (
    day: Pick<
        LessonAvailableSlotDay,
        'schoolClosed' | 'closureNote' | 'dailyLimitReached'
    >,
): string => {
    if (day.schoolClosed) {
        return day.closureNote
            ? `Szkoła jest zamknięta: ${day.closureNote}.`
            : 'Szkoła jest zamknięta w tym dniu.';
    }
    if (day.dailyLimitReached) {
        return 'Kursant ma już tego dnia dzienny limit jazd z § 11.';
    }
    return 'Brak wolnych godzin w tym dniu.';
};
