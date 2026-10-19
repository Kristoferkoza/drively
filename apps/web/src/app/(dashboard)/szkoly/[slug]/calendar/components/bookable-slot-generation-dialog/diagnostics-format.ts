import { formatCountPl } from '@/utils/pluralize-pl';

import {
    type BookableSlotGenerationBlockedRange,
    type BookableSlotGenerationRange,
    type GeneratedBookableSlotDay,
    type GeneratedBookableSlotPreviewAttentionFilter,
    type getGeneratedBookableSlotPreviewDayBadges,
} from '../../lib/bookable-slot-generation';
import { formatBookableSlotCount } from './bookable-slot-generation-dialog-utils';

export const formatRange = (range: BookableSlotGenerationRange) =>
    `${range.startTime}-${range.endTime} (${range.durationMinutes} min)`;

const formatFreeRangeCount = (count: number) =>
    formatCountPl(count, {
        one: 'wolny zakres',
        few: 'wolne zakresy',
        many: 'wolnych zakresów',
    });

const formatBlockedRangeCount = (count: number) =>
    formatCountPl(count, {
        one: 'blokada',
        few: 'blokady',
        many: 'blokad',
    });

export const formatScheduledLessonBlockCount = (count: number) =>
    formatCountPl(count, {
        one: 'zakres zajęty lekcją',
        few: 'zakresy zajęte lekcjami',
        many: 'zakresów zajętych lekcjami',
    });

export const formatInstructorUnavailabilityBlockCount = (count: number) =>
    formatCountPl(count, {
        one: 'blokada niedostępnością',
        few: 'blokady niedostępnościami',
        many: 'blokad niedostępnościami',
    });

export const formatExistingBookableSlotBlockCount = (count: number) =>
    formatCountPl(count, {
        one: 'zakres zajęty istniejącym terminem',
        few: 'zakresy zajęte istniejącymi terminami',
        many: 'zakresów zajętych istniejącymi terminami',
    });

export const formatBlockedRangeGroupCount = (
    source: BookableSlotGenerationBlockedRange['source'],
    count: number,
) => {
    switch (source) {
        case 'scheduled_lesson':
            return formatScheduledLessonBlockCount(count);
        case 'instructor_unavailability':
            return formatInstructorUnavailabilityBlockCount(count);
        case 'existing_bookable_slot':
            return formatExistingBookableSlotBlockCount(count);
        default: {
            const _exhaustive: never = source;
            return _exhaustive;
        }
    }
};

export const getBlockedRangeGroupTitle = (
    source: BookableSlotGenerationBlockedRange['source'],
) => {
    switch (source) {
        case 'scheduled_lesson':
            return 'Jazdy';
        case 'instructor_unavailability':
            return 'Niedostępności';
        case 'existing_bookable_slot':
            return 'Istniejące wolne terminy';
        default: {
            const _exhaustive: never = source;
            return _exhaustive;
        }
    }
};

export const formatAttentionDayCount = (count: number) =>
    formatCountPl(count, {
        one: 'dzień wymagający uwagi',
        few: 'dni wymagające uwagi',
        many: 'dni wymagających uwagi',
    });

export const formatHiddenDayCount = (count: number) =>
    formatCountPl(count, {
        one: 'ukryty dzień',
        few: 'ukryte dni',
        many: 'ukrytych dni',
    });

export const formatReadyDayCount = (count: number) =>
    formatCountPl(count, {
        one: 'dzień gotowy',
        few: 'dni gotowe',
        many: 'dni gotowych',
    });

export const formatNoSlotDayCount = (count: number) =>
    formatCountPl(count, {
        one: 'dzień bez terminów',
        few: 'dni bez terminów',
        many: 'dni bez terminów',
    });

export const formatWarningDayCount = (count: number) =>
    formatCountPl(count, {
        one: 'dzień z ostrzeżeniem',
        few: 'dni z ostrzeżeniami',
        many: 'dni z ostrzeżeniami',
    });

export const formatBlockedDayCount = (count: number) =>
    formatCountPl(count, {
        one: 'dzień z blokadami',
        few: 'dni z blokadami',
        many: 'dni z blokadami',
    });

const formatNoAvailabilityWarningCount = (count: number) =>
    formatCountPl(count, {
        one: 'brak dostępności',
        few: 'braki dostępności',
        many: 'braków dostępności',
    });

const formatFullyBlockedWarningCount = (count: number) =>
    formatCountPl(count, {
        one: 'całość zablokowana',
        few: 'dni w całości zablokowane',
        many: 'dni w całości zablokowanych',
    });

const formatPastDayWarningCount = (count: number) =>
    formatCountPl(count, {
        one: 'przeszły dzień',
        few: 'przeszłe dni',
        many: 'przeszłych dni',
    });

const formatTooShortRemainingRangeWarningCount = (count: number) =>
    formatCountPl(count, {
        one: 'za krótki zakres',
        few: 'za krótkie zakresy',
        many: 'za krótkich zakresów',
    });

const formatReplacementSlotCount = (count: number) =>
    formatCountPl(count, {
        one: 'termin do zastąpienia',
        few: 'terminy do zastąpienia',
        many: 'terminów do zastąpienia',
    });

export const formatDiagnosticsBadgeLabel = (
    badge: ReturnType<typeof getGeneratedBookableSlotPreviewDayBadges>[number],
) => {
    switch (badge.type) {
        case 'no_slots':
            return 'brak terminów';
        case 'no_availability':
            return formatNoAvailabilityWarningCount(badge.count);
        case 'fully_blocked':
            return formatFullyBlockedWarningCount(badge.count);
        case 'past_day':
            return formatPastDayWarningCount(badge.count);
        case 'too_short_remaining_range':
            return formatTooShortRemainingRangeWarningCount(badge.count);
        case 'blocked_scheduled_lesson':
            return formatScheduledLessonBlockCount(badge.count);
        case 'blocked_instructor_unavailability':
            return formatInstructorUnavailabilityBlockCount(badge.count);
        case 'blocked_existing_bookable_slot':
            return formatExistingBookableSlotBlockCount(badge.count);
        case 'replacement':
            return formatReplacementSlotCount(badge.count);
        default: {
            const _exhaustive: never = badge.type;
            return _exhaustive;
        }
    }
};

export const attentionFilters: {
    label: string;
    value: GeneratedBookableSlotPreviewAttentionFilter;
}[] = [
    { label: 'Wszystkie', value: 'all' },
    { label: 'Brak terminów', value: 'no_slots' },
    { label: 'Brak dostępności', value: 'no_availability' },
    { label: 'Całość zablokowana', value: 'fully_blocked' },
    { label: 'Przeszły dzień', value: 'past_day' },
    { label: 'Za krótki zakres', value: 'too_short_remaining_range' },
    { label: 'Blokady: lekcje', value: 'blocked_scheduled_lesson' },
    {
        label: 'Blokady: niedostępności',
        value: 'blocked_instructor_unavailability',
    },
    {
        label: 'Blokady: wolne terminy',
        value: 'blocked_existing_bookable_slot',
    },
];

export const getDaySummary = (day: GeneratedBookableSlotDay) =>
    `${formatBookableSlotCount(day.slots.length)} · ${formatFreeRangeCount(
        day.diagnostics.remainingRanges.length,
    )} · ${formatBlockedRangeCount(day.diagnostics.blockedRanges.length)}`;

export const getDayAccordionTone = (day: GeneratedBookableSlotDay) => {
    if (day.slots.length === 0) {
        return 'danger';
    }

    if (day.diagnostics.warnings.length > 0) {
        return 'warning';
    }

    return 'default';
};
