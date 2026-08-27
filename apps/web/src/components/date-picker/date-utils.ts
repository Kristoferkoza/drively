import { format, startOfToday } from 'date-fns';
import { pl } from 'date-fns/locale';
import type { Matcher } from 'react-day-picker';

import type { DateRangeValue } from './types';

const DATE_INPUT_FORMAT = 'yyyy-MM-dd';
const DATE_LABEL_FORMAT = 'dd.MM.yyyy';

export const parseDateInputValue = (value?: string): Date | undefined => {
    if (!value) return undefined;

    const [year, month, day] = value.split('-').map(Number);

    if (!year || !month || !day) return undefined;

    const date = new Date(year, month - 1, day);

    if (Number.isNaN(date.getTime())) return undefined;

    return date.getFullYear() === year &&
        date.getMonth() === month - 1 &&
        date.getDate() === day
        ? date
        : undefined;
};

export const formatDateInputValue = (date?: Date): string =>
    date ? format(date, DATE_INPUT_FORMAT) : '';

export const formatDateLabel = (value?: string): string | null => {
    const date = parseDateInputValue(value);

    return date ? format(date, DATE_LABEL_FORMAT, { locale: pl }) : null;
};

/**
 * Combine the whole-calendar `disabled` boolean with the past/future-date
 * matchers (QA-WEB-010). A fully disabled field wins outright; otherwise the
 * two matchers compose additively, so a future caller could ask for both at
 * once (there is currently no such caller - each dialog blocks one side).
 */
export const buildDatePickerDisabledMatcher = (
    disabled: boolean | undefined,
    {
        disablePastDates,
        disableFutureDates,
    }: { disablePastDates?: boolean; disableFutureDates?: boolean },
): boolean | Matcher[] | undefined => {
    if (disabled) return true;

    const matchers: Matcher[] = [];
    if (disablePastDates) matchers.push({ before: startOfToday() });
    if (disableFutureDates) matchers.push({ after: new Date() });

    return matchers.length > 0 ? matchers : undefined;
};

export const formatRangeLabel = (value: DateRangeValue): string | null => {
    const fromLabel = formatDateLabel(value.from);
    const toLabel = formatDateLabel(value.to);

    if (fromLabel && toLabel) {
        return fromLabel === toLabel ? fromLabel : `${fromLabel} - ${toLabel}`;
    }

    if (fromLabel) return `Od ${fromLabel}`;
    if (toLabel) return `Do ${toLabel}`;

    return null;
};
