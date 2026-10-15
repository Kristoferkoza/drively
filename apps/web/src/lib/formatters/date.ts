export const LOCALE = 'pl-PL';
const TIMEZONE = 'Europe/Warsaw';
export const EMPTY_DATE_LABEL = '-';

export type DateInput = Date | string | number;

const dateFormatter = new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
});

const dateFormatterLong = new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIMEZONE,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
});

const dayMonthFormatter = new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIMEZONE,
    day: '2-digit',
    month: '2-digit',
});

const timeFormatter = new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
});

const dateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
});

const dateTimeFormatterLong = new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIMEZONE,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
});

const monthYearFormatter = new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIMEZONE,
    month: 'long',
    year: 'numeric',
});

const weekdayFormatter = new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIMEZONE,
    weekday: 'long',
});

export interface FormatDateOptions {
    long?: boolean;
    fallback?: string;
}

export type FormatDateTimeOptions = FormatDateOptions;

const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());

export const toDate = (value: DateInput | null | undefined): Date | null => {
    if (value == null) return null;

    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
};

export const formatDate = (
    value: DateInput | null | undefined,
    options?: FormatDateOptions,
): string => {
    const date = toDate(value);
    if (!date) return options?.fallback ?? EMPTY_DATE_LABEL;

    return options?.long
        ? dateFormatterLong.format(date)
        : dateFormatter.format(date);
};

export const formatDayMonth = (value: DateInput | null | undefined): string => {
    const date = toDate(value);
    if (!date) return EMPTY_DATE_LABEL;

    return dayMonthFormatter.format(date);
};

export const formatDay = (value: DateInput | null | undefined): string => {
    const date = toDate(value);
    if (!date) return EMPTY_DATE_LABEL;

    return cap(weekdayFormatter.format(date));
};

export const formatIsoDate = (value: DateInput): string => {
    const date = toDate(value);
    if (!date) return '';

    const parts = dateFormatter.formatToParts(date);
    const get = (t: Intl.DateTimeFormatPartTypes): string =>
        parts.find((p) => p.type === t)?.value ?? '';

    return `${get('year')}-${get('month')}-${get('day')}`;
};

export const formatTime = (value: DateInput | null | undefined): string => {
    const date = toDate(value);
    if (!date) return EMPTY_DATE_LABEL;

    return timeFormatter.format(date);
};

/** The API sends a time of day as `HH:mm:ss`; a schedule is read in hours and minutes. */
export const formatHourMinute = (time: string): string => time.slice(0, 5);

export const formatDateTime = (
    value: DateInput | null | undefined,
    options?: FormatDateTimeOptions,
): string => {
    const date = toDate(value);
    if (!date) return options?.fallback ?? EMPTY_DATE_LABEL;

    return options?.long
        ? dateTimeFormatterLong.format(date)
        : dateTimeFormatter.format(date);
};

/** A range within one day names its date once: "14.08.2026, 08:00–09:30". */
export const formatDateTimeRange = (
    start: DateInput | null | undefined,
    end: DateInput | null | undefined,
): string => {
    const from = toDate(start);
    const to = toDate(end);
    if (from && to && formatIsoDate(from) === formatIsoDate(to)) {
        return `${formatDateTime(from)}–${formatTime(to)}`;
    }

    return `${formatDateTime(from)} – ${formatDateTime(to)}`;
};

export const formatMonthYear = (
    value: DateInput | null | undefined,
): string => {
    const date = toDate(value);
    if (!date) return EMPTY_DATE_LABEL;

    return cap(monthYearFormatter.format(date));
};
