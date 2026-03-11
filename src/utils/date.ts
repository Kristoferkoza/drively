export const LOCALE = 'pl-PL';
export const TIMEZONE = 'Europe/Warsaw';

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
}

export type FormatDateTimeOptions = FormatDateOptions;

/** Capitalize the first letter */
const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());

/**
 * Format a Date into a localized string using the Polish locale.
 *
 * @param date - Date object
 * @param options.long - Use long format with full month name. Defaults fo `false`.
 * @returns the formatted date string, (e.g., "05.12.2025" or "5 grudnia 2025" when `long: true`)
 */
export const formatDate = (date: Date, options?: FormatDateOptions): string =>
    options?.long ? dateFormatterLong.format(date) : dateFormatter.format(date);

/**
 * Format a Date into a weekday name using the Polish locale.
 *
 * @param date - Date object
 * @returns the formatted weekday string, (e.g., "Poniedziałek")
 */
export const formatDay = (date: Date): string =>
    cap(weekdayFormatter.format(date));

/**
 * Format a Date into a YYYY-MM-DD ISO format using the Polish locale.
 *
 * @param date - Date object
 * @returns the formatted ISO date string, (e.g., "2020-01-01")
 */
export const formatIsoDate = (date: Date): string => {
    const parts = dateFormatter.formatToParts(date);
    const get = (t: Intl.DateTimeFormatPartTypes): string =>
        parts.find((p) => p.type === t)?.value ?? '';

    return `${get('year')}-${get('month')}-${get('day')}`;
};

/**
 * Format a Date into a HH:MM string using the Polish locale.
 *
 * @param date - Date object
 * @returns the formatted time string, (e.g., "14:30")
 */
export const formatTime = (date: Date): string => timeFormatter.format(date);

/**
 * Format a Date into a `{date} [HH:MM]` string using the Polish locale.
 *
 * @param date - Date object
 * @param options.long - Use long format with full month name. Defaults fo `false`.
 * @returns the formatted date and time string, (e.g., "31.07.2025 14:30" or "31 lipca 2025 14:30" when `long: true`)
 */
export const formatDateTime = (
    date: Date,
    options?: FormatDateTimeOptions,
): string =>
    options?.long
        ? dateTimeFormatterLong.format(date)
        : dateTimeFormatter.format(date);

/**
 * Format a Date into a "Month YYYY" string using the Polish locale.
 *
 * @param date - Date object
 * @returns the formatted month and year string, (e.g., "Sierpień 2025")
 */
export const formatMonthYear = (date: Date): string =>
    cap(monthYearFormatter.format(date));

/**
 * Calculate the number of days between today and a given date, ignoring time components.
 *
 * @param date - The date to compare against today
 * @returns the number of days since the given date
 */
export const daysSince = (date: Date): number => {
    const normalizedDate = new Date(date);
    const today = new Date();

    normalizedDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    const diffTime = today.getTime() - normalizedDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    return diffDays;
};
