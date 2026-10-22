/**
 * Days of week in stable order for UI / sorting.
 */
export const WEEKDAYS = [
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
    'SATURDAY',
    'SUNDAY',
] as const;

export type DayOfWeek = (typeof WEEKDAYS)[number];

export const DAY_LABELS_PL: Record<DayOfWeek, string> = {
    MONDAY: 'poniedziałek',
    TUESDAY: 'wtorek',
    WEDNESDAY: 'środa',
    THURSDAY: 'czwartek',
    FRIDAY: 'piątek',
    SATURDAY: 'sobota',
    SUNDAY: 'niedziela',
};
