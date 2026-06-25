import type { CSSProperties } from 'react';

import type {
    ScheduleCalendarEvent,
    ScheduleCalendarEventMode,
    ScheduleCalendarEventTone,
} from './types';

const eventToneClasses: Record<ScheduleCalendarEventTone, string> = {
    primary: 'border-blue-600/25 bg-blue-600 text-white',
    secondary: 'border-navy-700/25 bg-navy-700 text-white',
    success: 'border-green-600/25 bg-green-600 text-white',
    warning:
        'border-yellow-500/35 bg-yellow-500/15 text-yellow-700 dark:text-yellow-300',
    destructive: 'border-red-600/25 bg-red-600/12 text-red-600',
    info: 'border-blue-600/20 bg-blue-600/12 text-blue-600',
    muted: 'border-border bg-muted text-muted-foreground',
};

const backgroundToneClasses: Record<ScheduleCalendarEventTone, string> = {
    primary: 'border-blue-600/15 bg-blue-600/10 text-blue-600',
    secondary: 'border-secondary/20 bg-secondary/10 text-secondary',
    success: 'border-green-600/15 bg-green-600/10 text-green-600',
    warning:
        'border-yellow-500/25 bg-yellow-500/12 text-yellow-700 dark:text-yellow-300',
    destructive: 'border-red-600/15 bg-red-600/10 text-red-600',
    info: 'border-blue-600/15 bg-blue-600/10 text-blue-600',
    muted: 'border-border bg-muted/70 text-muted-foreground',
};

const eventAccentClasses: Record<ScheduleCalendarEventTone, string> = {
    primary: 'before:bg-blue-600',
    secondary: 'before:bg-navy-700',
    success: 'before:bg-green-600',
    warning: 'before:bg-yellow-500',
    destructive: 'before:bg-red-600',
    info: 'before:bg-blue-600',
    muted: 'before:bg-muted-foreground',
};

/**
 * Resolves event classes from semantic calendar event data.
 *
 * The shared calendar does not inspect domain event types. Feature pages choose
 * the tone and visual role while this helper maps those generic semantics to the
 * actual Tailwind classes used by the timeline.
 */
export const getScheduleCalendarEventClassName = (
    event: ScheduleCalendarEvent,
): string =>
    event.visualRole === 'background' ||
    event.visualRole === 'background-overlay'
        ? backgroundToneClasses[event.tone]
        : eventToneClasses[event.tone];

/** Returns the small leading accent used on foreground event cards. */
export const getScheduleCalendarEventAccentClassName = (
    event: ScheduleCalendarEvent,
): string => eventAccentClasses[event.tone];

/**
 * Returns absolute-positioning classes for timeline layers.
 *
 * Availability backgrounds are intentionally wider than concrete events. This
 * leaves a thin visible gutter when a day is fully filled with bookable slots or
 * lessons, so users can still read the underlying schedule context.
 */
export const getScheduleCalendarEventPlacementClassName = (
    event: ScheduleCalendarEvent,
): string => {
    const visualRole = event.visualRole ?? 'event';

    switch (visualRole) {
        case 'background':
            return 'right-0 left-0 z-10 rounded-sm border-x-0 shadow-none hover:shadow-sm';
        case 'background-overlay':
            return 'right-1 left-1 z-[15] border-dashed shadow-none hover:shadow-sm';
        case 'event':
            return 'right-2.5 left-2.5 z-20';
    }
};

/**
 * Keeps event kind chips only where cards have enough width.
 *
 * Mobile renders one day at a time, so the chip can help users distinguish
 * event types. Tablet and regular desktop week views split the calendar into
 * seven narrow columns, so the chip is hidden there and comes back only on
 * very wide screens. Plain list rendering keeps the chip visible because it is
 * not constrained by the timeline column width.
 */
export const getScheduleCalendarEventKindLabelVisibilityClassName = (
    mode: ScheduleCalendarEventMode,
): string =>
    mode === 'absolute' ? 'md:hidden 2xl:inline-flex' : 'inline-flex';

interface ScheduleCalendarEventCollisionStyleInput {
    columnIndex: number;
    columnCount: number;
}

const collisionIndicatorClasses: Record<ScheduleCalendarEventTone, string> = {
    primary: 'bg-black/25 text-white ring-white/20',
    secondary: 'bg-black/25 text-white ring-white/20',
    success: 'bg-black/25 text-white ring-white/20',
    warning: 'bg-white/85 text-yellow-800 ring-yellow-700/15',
    destructive: 'bg-white/85 text-red-700 ring-red-700/15',
    info: 'bg-white/85 text-blue-700 ring-blue-700/15',
    muted: 'bg-white/85 text-gray-700 ring-gray-700/15',
};

/**
 * Returns inline horizontal placement for overlapping foreground cards.
 *
 * The base non-colliding case remains controlled by Tailwind placement classes.
 * Once cards overlap, inline style wins over the default left/right utilities
 * and splits the foreground gutter into equal columns with a small visual gap.
 */
export const getScheduleCalendarEventCollisionStyle = ({
    columnIndex,
    columnCount,
}: ScheduleCalendarEventCollisionStyleInput): CSSProperties | undefined => {
    if (columnCount <= 1) return undefined;

    const columnWidth = 100 / columnCount;

    return {
        left: `calc(${columnIndex * columnWidth}% + 0.375rem)`,
        right: 'auto',
        width: `calc(${columnWidth}% - 0.5rem)`,
    };
};

/** Returns classes for the small 1/3-style indicator on crowded collisions. */
export const getScheduleCalendarEventCollisionIndicatorClassName = (
    event: ScheduleCalendarEvent,
): string => collisionIndicatorClasses[event.tone];

/** Maps backend legend item types to the small visual dots shown in legends. */
export const getScheduleCalendarLegendDotClassName = (type: string): string => {
    switch (type) {
        case 'lesson':
            return 'bg-blue-600';
        case 'bookable_slot':
            return 'bg-green-600';
        case 'school_availability':
            return 'bg-blue-600/20 ring-1 ring-blue-600/30';
        case 'instructor_availability':
            return 'bg-secondary/10 ring-1 ring-secondary/30';
        case 'unavailable':
            return 'bg-red-600/20 ring-1 ring-red-600/30';
        default:
            return 'bg-muted';
    }
};
