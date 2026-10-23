const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const isIsoDateString = (value: unknown): value is string =>
    typeof value === 'string' && ISO_DATE_PATTERN.test(value);

// Null for a day the calendar does not have (2023-02-31), which `Date` would
// otherwise roll over into the next month.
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
