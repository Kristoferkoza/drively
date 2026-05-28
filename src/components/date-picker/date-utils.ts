import { format } from 'date-fns';
import { pl } from 'date-fns/locale';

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

export const formatRangeLabel = (value: DateRangeValue): string | null => {
    const fromLabel = formatDateLabel(value.from);
    const toLabel = formatDateLabel(value.to);

    if (fromLabel && toLabel) {
        return fromLabel === toLabel ? fromLabel : `${fromLabel} – ${toLabel}`;
    }

    if (fromLabel) return `Od ${fromLabel}`;
    if (toLabel) return `Do ${toLabel}`;

    return null;
};
