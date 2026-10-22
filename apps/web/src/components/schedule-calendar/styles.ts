import type { CSSProperties } from 'react';

import { safeGet } from '@/utils/safe-get';

import type {
    ScheduleCalendarEvent,
    ScheduleCalendarEventPattern,
    ScheduleCalendarEventTone,
} from './types';

// Wash plus a coloured edge, never a solid fill (mockup
// `docs/design/02-kalendarz.html`): saturated blocks made a week of lessons read
// as one navy wall (DESIGN.md, pt. 5: colour is a signal).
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

// The tone rides on the card's own left border (`border-left: 4px solid`), not an
// inset `::before` bar, which needed padding to clear it and cost a strip of an
// already narrow column to draw a line the border draws anyway.
const eventAccentClasses: Record<ScheduleCalendarEventTone, string> = {
    primary: 'border-l-blue-600',
    secondary: 'border-l-navy-700',
    success: 'border-l-green-600',
    warning: 'border-l-yellow-500',
    destructive: 'border-l-red-600',
    info: 'border-l-blue-600',
    muted: 'border-l-muted-foreground',
};

/** Feature pages choose tone and visual role; this maps those semantics to Tailwind classes. */
export const getScheduleCalendarEventClassName = (
    event: ScheduleCalendarEvent,
): string =>
    event.visualRole === 'background' ||
    event.visualRole === 'background-overlay'
        ? backgroundToneClasses[event.tone]
        : eventToneClasses[event.tone];

export const getScheduleCalendarEventAccentClassName = (
    event: ScheduleCalendarEvent,
): string => eventAccentClasses[event.tone];

// The hatch keeps the tone wash underneath and paints with `--color-border`, so
// it reads in both themes. It takes the pattern rather than the event, so the
// legend key can draw the same swatch without inventing a fake event.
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

/** Availability backgrounds are wider than events on purpose, leaving a gutter on a full day. */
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

/** Visible at every width: hidden 768-1536px left the kind on colour alone (WCAG 2.2 SC 1.4.1). */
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

/** Inline style wins over the default left/right utilities once cards overlap. */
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

// A solid dot for a card's tone; secondary is the wash an instructor's availability draws.
const legendDotToneClasses: Record<ScheduleCalendarEventTone, string> = {
    primary: 'bg-blue-600',
    secondary: 'bg-secondary/10 ring-1 ring-secondary/30',
    success: 'bg-green-600',
    warning: 'bg-yellow-500',
    destructive: 'bg-red-600',
    info: 'bg-blue-600',
    muted: 'bg-muted',
};

export const getScheduleCalendarLegendDotClassName = (
    tone: ScheduleCalendarEventTone | undefined,
): string => safeGet(legendDotToneClasses, tone) ?? 'bg-muted';
