import type {
    ScheduleCalendarEventPattern,
    ScheduleCalendarLegendItem,
} from '@/components/schedule-calendar';

// The shared calendar knows tones, not domain statuses, and tones cannot carry
// this: a proposal shares `warning` with other pending states and an absence
// shares `destructive` with every unavailability block.
export const getLessonCalendarEventPattern = (event: {
    type: string;
    status?: string;
}): ScheduleCalendarEventPattern | undefined => {
    if (event.type !== 'lesson') return undefined;
    if (event.status === 'proposed') return 'dashed';
    if (event.status === 'no_show') return 'hatched';

    return undefined;
};

// Legend items rather than a separate prop: an item carrying a `pattern` is a key,
// one without it is a filter, so a calendar without lesson statuses grows no key.
export const lessonCalendarPatternLegend: readonly ScheduleCalendarLegendItem[] =
    [
        { type: 'lesson_proposed', label: 'Propozycja', pattern: 'dashed' },
        { type: 'lesson_no_show', label: 'Nieobecność', pattern: 'hatched' },
    ];
