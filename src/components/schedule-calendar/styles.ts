import type { ScheduleCalendarEvent } from './types';

/**
 * Resolves event card classes from semantic calendar event data.
 *
 * The special cases support Drively's first calendar domains, but the fallback
 * uses the event tone so other modules can reuse the component without adding a
 * new event type for every feature.
 */
export const getScheduleCalendarEventClassName = (
    event: ScheduleCalendarEvent,
): string => {
    if (event.type === 'bookable_slot') {
        return 'border-green-600/20 bg-green-600/10 text-green-600';
    }

    if (
        event.type === 'school_unavailable' ||
        event.type === 'instructor_unavailable'
    ) {
        return 'border-red-600/20 bg-red-100 text-red-600';
    }

    if (
        event.type === 'school_availability' ||
        event.type === 'instructor_availability'
    ) {
        return 'border-blue-600/15 bg-blue-100/70 text-blue-600';
    }

    switch (event.tone) {
        case 'primary':
            return 'border-blue-600/20 bg-blue-600 text-white';
        case 'secondary':
            return 'border-purple-700/20 bg-purple-700 text-white';
        case 'success':
            return 'border-green-600/20 bg-green-600 text-white';
        case 'warning':
            return 'border-yellow-500/30 bg-yellow-100 text-yellow-700';
        case 'destructive':
            return 'border-red-600/20 bg-red-100 text-red-600';
        case 'info':
            return 'border-blue-600/15 bg-blue-100/70 text-blue-600';
        case 'muted':
            return 'border-gray-200 bg-gray-100 text-gray-600';
    }
};

/** Maps backend legend item types to the small visual dots shown in legends. */
export const getScheduleCalendarLegendDotClassName = (
    type: string,
): string => {
    switch (type) {
        case 'lesson':
            return 'bg-blue-600';
        case 'bookable_slot':
            return 'bg-green-600';
        case 'availability':
            return 'bg-blue-100 ring-1 ring-blue-600/30';
        case 'unavailable':
            return 'bg-red-100 ring-1 ring-red-600/30';
        default:
            return 'bg-muted';
    }
};
