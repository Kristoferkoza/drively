import type {
    ScheduleCalendarEventPattern,
    ScheduleCalendarLegendItem,
} from '@/components/schedule-calendar';

// The shared calendar knows tones, not domain statuses, and tones cannot carry
// this distinction: a proposal shares `warning` with other pending states and
// an absence shares `destructive` with every unavailability block. All three
// lesson calendars go through this, since they receive the same lowercased
// statuses. Only the two states the accepted mockup patterns are mapped.
export const getLessonCalendarEventPattern = (event: {
    type: string;
    status?: string;
}): ScheduleCalendarEventPattern | undefined => {
    if (event.type !== 'lesson') return undefined;
    if (event.status === 'proposed') return 'dashed';
    if (event.status === 'no_show') return 'hatched';

    return undefined;
};

// Legend items rather than a separate prop, because the calendar already takes
// its legend from the page: an item carrying a `pattern` is a key, one without
// it is a filter. A calendar that never shows lesson statuses simply does not
// append these, so no screen grows a key for something it cannot draw.
export const lessonCalendarPatternLegend: readonly ScheduleCalendarLegendItem[] =
    [
        { type: 'lesson_proposed', label: 'Propozycja', pattern: 'dashed' },
        { type: 'lesson_no_show', label: 'Nieobecność', pattern: 'hatched' },
    ];
