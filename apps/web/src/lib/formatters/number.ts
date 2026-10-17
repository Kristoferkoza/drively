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

// Hours of practice, spelled one way: five call sites formatted the same quantity
// five ways, so one learner's screen showed a rounded value beside a decimal point
// Polish does not use. Fractions are reachable, the form steps by 15 minutes.
export const formatPracticeHours = (units: number): string =>
    `${formatNumber(units)} godz.`;

// The count is this person's learners, not the school's: "2 aktywni kursanci"
// beside a school panel showing 91 read as a contradiction.
export const formatOwnStudents = (count: number): string =>
    `Twoi kursanci: ${formatNumber(count)}`;

// A withheld pass rate is not zero and not a secret: below the k-anonymity
// threshold the number would describe one learner's exam rather than a school,
// so the backend sends nothing and every surface says the same thing about it.
const EMPTY_PASS_RATE_LABEL = 'za mało wyników';

export const formatPassRate = (value: number | null): string =>
    value === null ? EMPTY_PASS_RATE_LABEL : formatPercent(value);

export const EMPTY_RATING_LABEL = '-';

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

/** Minutes as „X godz. Y min"; `keepZeroParts` prints „0 godz. 30 min", which a fixed print template needs. */
export const formatMinutesDuration = (
    totalMinutes: number,
    { keepZeroParts = false }: { keepZeroParts?: boolean } = {},
): string => {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (keepZeroParts) return `${hours} godz. ${minutes} min`;
    if (hours === 0) return `${minutes} min`;
    return minutes === 0 ? `${hours} godz.` : `${hours} godz. ${minutes} min`;
};
