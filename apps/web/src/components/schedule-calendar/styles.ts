import type { CSSProperties } from 'react';

import type {
    ScheduleCalendarEvent,
    ScheduleCalendarEventMode,
    ScheduleCalendarEventPattern,
    ScheduleCalendarEventTone,
} from './types';

// Wash plus a coloured edge, never a solid fill (mockup
// `docs/design/02-kalendarz.html`, task `L26-AUD-02`). Three tones used to paint
// saturated blocks with white text, so a week of lessons read as one navy wall:
// every card shouted equally and the type was carried only by a label nobody
// could reach past the colour. The card is now a quiet surface, the type lives
// on the thick left border, and only a conflict raises the whole outline - the
// same rule the rest of the product follows (DESIGN.md §5: colour is a signal).
const eventToneClasses: Record<ScheduleCalendarEventTone, string> = {
    primary: 'border-border bg-blue-600/10 text-foreground',
    secondary: 'border-border bg-navy-700/10 text-foreground',
    success: 'border-border bg-green-600/10 text-foreground',
    warning: 'border-border bg-yellow-500/15 text-foreground',
    destructive: 'border-red-600/60 bg-red-600/10 text-foreground',
    info: 'border-border bg-blue-600/8 text-foreground',
    muted: 'border-border bg-muted text-muted-foreground',
};

const backgroundToneClasses: Record<ScheduleCalendarEventTone, string> = {
    primary: 'border-blue-600/15 bg-blue-600/10 text-info-text',
    secondary: 'border-secondary/20 bg-secondary/10 text-secondary',
    success: 'border-green-600/15 bg-green-600/10 text-success-text',
    warning: 'border-yellow-500/25 bg-yellow-500/12 text-warning-text',
    destructive: 'border-red-600/15 bg-red-600/10 text-danger-text',
    info: 'border-blue-600/15 bg-blue-600/10 text-info-text',
    muted: 'border-border bg-muted/70 text-muted-foreground',
};

// The tone rides on the card's own left border, as in the mockup
// (`border-left: 4px solid`). It used to be an inset bar drawn with `::before`,
// which needed padding to clear it and so cost a strip of the card on a column
// that is already narrow - all to draw a line the border was going to draw
// anyway (owner, 2026-07-29).
const eventAccentClasses: Record<ScheduleCalendarEventTone, string> = {
    primary: 'border-l-blue-600',
    secondary: 'border-l-navy-700',
    success: 'border-l-green-600',
    warning: 'border-l-yellow-500',
    destructive: 'border-l-red-600',
    info: 'border-l-blue-600',
    muted: 'border-l-muted-foreground',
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

/** Returns the left-border colour that carries the tone on a foreground card. */
export const getScheduleCalendarEventAccentClassName = (
    event: ScheduleCalendarEvent,
): string => eventAccentClasses[event.tone];

/**
 * Returns the classes of a card texture, empty when there is none.
 *
 * Texture is drawn over the tone, never instead of it (mockup
 * `docs/design/02-kalendarz.html`): the hatch keeps the tone wash underneath and
 * paints its diagonals with `--color-border`, so it reads in both themes, and
 * the dashed outline reuses the border the card already has.
 *
 * It takes the pattern rather than the event so the legend key can draw the
 * exact same swatch without inventing a fake event.
 */
export const getScheduleCalendarEventPatternClassName = (
    pattern: ScheduleCalendarEventPattern | undefined,
): string => {
    switch (pattern) {
        case 'dashed':
            return 'border-dashed';
        case 'hatched':
            return 'bg-[image:repeating-linear-gradient(45deg,transparent,transparent_6px,var(--color-border)_6px,var(--color-border)_7px)]';
        case undefined:
            return '';
    }
};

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
            return 'right-0 left-0 z-10 rounded-sm border-x-0 shadow-none ';
        case 'background-overlay':
            return 'right-1 left-1 z-[15] border-dashed shadow-none ';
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
/**
 * The event-kind label stays visible at every width. Previously
 * `md:hidden 2xl:inline-flex` hid it between 768 and 1536 px (a typical office
 * laptop width), and in that range the event kind was carried by color alone
 * (WCAG 2.2 SC 1.4.1). The label has `truncate`, so it shortens inside a
 * narrow tile instead of pushing the layout out.
 */
export const getScheduleCalendarEventKindLabelVisibilityClassName = (
    _mode: ScheduleCalendarEventMode,
): string => 'inline-flex';

interface ScheduleCalendarEventCollisionStyleInput {
    columnIndex: number;
    columnCount: number;
}

const collisionIndicatorClasses: Record<ScheduleCalendarEventTone, string> = {
    primary: 'bg-black/25 text-white ring-white/20',
    secondary: 'bg-black/25 text-white ring-white/20',
    success: 'bg-black/25 text-white ring-white/20',
    warning: 'bg-white/85 text-gray-950 ring-yellow-700/20',
    destructive: 'bg-white/85 text-red-600 ring-red-600/20',
    info: 'bg-white/85 text-blue-600 ring-blue-600/20',
    muted: 'bg-white/85 text-gray-950 ring-gray-950/15',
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
        case 'school_extra_availability':
            return 'bg-green-600/20 ring-1 ring-green-600/30';
        case 'instructor_availability':
            return 'bg-secondary/10 ring-1 ring-secondary/30';
        case 'unavailable':
            return 'bg-red-600/20 ring-1 ring-red-600/30';
        default:
            return 'bg-muted';
    }
};
