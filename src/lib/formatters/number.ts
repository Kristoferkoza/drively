import { LOCALE } from './date';

const numberFormatter = new Intl.NumberFormat(LOCALE);

export const clampPercent = (value: number): number => {
    if (Number.isNaN(value)) return 0;
    if (value < 0) return 0;
    if (value > 100) return 100;
    return value;
};

export const calculatePercent = (value: number, total: number): number => {
    if (total <= 0) return 0;
    return clampPercent(Math.round((value / total) * 100));
};

export const formatNumber = (value: number): string =>
    numberFormatter.format(value);

export const formatPercent = (value: number): string =>
    `${formatNumber(clampPercent(value))}%`;

export const EMPTY_RATING_LABEL = '—';

export interface FormatRatingOptions {
    fractionDigits?: number;
    fallback?: string;
}

export const formatRating = (
    value: number,
    { fractionDigits = 1, fallback }: FormatRatingOptions = {},
): string => {
    if (fallback !== undefined && value <= 0) return fallback;

    return new Intl.NumberFormat(LOCALE, {
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits,
    }).format(value);
};

export const formatDuration = (
    seconds: number | null | undefined,
    fallback = 'Brak czasu',
): string => {
    if (seconds == null) return fallback;

    const safeSeconds = Math.max(0, Math.floor(seconds));
    const minutes = Math.floor(safeSeconds / 60);
    const remainingSeconds = safeSeconds % 60;

    if (minutes <= 0) return `${remainingSeconds} s`;
    if (remainingSeconds === 0) return `${minutes} min`;

    return `${minutes} min ${remainingSeconds} s`;
};
