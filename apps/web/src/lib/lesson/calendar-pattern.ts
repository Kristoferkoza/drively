import type {
    ScheduleCalendarEventPattern,
    ScheduleCalendarLegendItem,
} from '@/components/schedule-calendar';

/**
 * Maps lesson statuses onto the calendar's non-colour card textures.
 *
 * The shared calendar knows tones, not domain statuses, and tones cannot carry
 * this distinction: a proposal shares `warning` with other pending states and an
 * absence shares `destructive` with every unavailability block, which in the
 * school-closures calendar is the ordinary content of the whole grid. So the
 * mapping lives here, next to the other lesson read-model helpers, and all three
 * lesson calendars (school, learner, aggregate) go through it - they receive the
 * same lowercased statuses from the same backend builder.
 *
 * Only the two states the accepted mockup (`docs/design/02-kalendarz.html`)
 * draws with a pattern are mapped. Cancelled and expired lessons stay a plain
 * muted card, as they are in the mockup.
 */
export const getLessonCalendarEventPattern = (event: {
    type: string;
    status?: string;
}): ScheduleCalendarEventPattern | undefined => {
    if (event.type !== 'lesson') return undefined;
    if (event.status === 'proposed') return 'dashed';
    if (event.status === 'no_show') return 'hatched';

    return undefined;
};

/**
 * Read-only legend entries explaining the two textures.
 *
 * They are legend items rather than a separate prop because the calendar
 * already takes its legend from the page: an item carrying a `pattern` is a key,
 * an item without one is a filter. Calendars that never show lesson statuses
 * (school closures) simply do not append these, so no screen grows a key for
 * something it cannot draw.
 */
export const lessonCalendarPatternLegend: readonly ScheduleCalendarLegendItem[] =
    [
        { type: 'lesson_proposed', label: 'Propozycja', pattern: 'dashed' },
        { type: 'lesson_no_show', label: 'Nieobecność', pattern: 'hatched' },
    ];
