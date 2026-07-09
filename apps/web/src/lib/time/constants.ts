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

export type DayLabelVariant = 'full' | 'short';

type DayLabels = {
    full: string;
    short: string;
};

export const DAY_LABELS_PL: Record<DayOfWeek, DayLabels> = {
    MONDAY: { full: 'poniedziałek', short: 'pon.' },
    TUESDAY: { full: 'wtorek', short: 'wt.' },
    WEDNESDAY: { full: 'środa', short: 'śr.' },
    THURSDAY: { full: 'czwartek', short: 'czw.' },
    FRIDAY: { full: 'piątek', short: 'pt.' },
    SATURDAY: { full: 'sobota', short: 'sob.' },
    SUNDAY: { full: 'niedziela', short: 'ndz.' },
};
