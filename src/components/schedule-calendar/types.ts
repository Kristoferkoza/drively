import type { ReactNode } from 'react';

/**
 * Visual intent used by the reusable schedule calendar.
 *
 * The calendar intentionally accepts semantic tones instead of hard-coded class
 * names from callers. This keeps domain-specific pages free to describe what an
 * event means, while the shared component decides how that meaning should look.
 */
export type ScheduleCalendarEventTone =
    | 'primary'
    | 'secondary'
    | 'success'
    | 'warning'
    | 'destructive'
    | 'muted'
    | 'info';

/**
 * Serializable event summary passed to interactive calendar overlays.
 *
 * The full `ScheduleCalendarEvent` may contain Date instances used by server
 * components to position events. Drawer and sheet components run on the client,
 * so they receive this string-only summary to keep the component boundary safe
 * and easy to reuse across Next.js routes.
 */
export interface ScheduleCalendarEventSummary {
    uuid: string;
    type: string;
    date: string;
    startTime: string;
    endTime: string;
    title: string;
    subtitle?: string;
    status?: string;
    statusLabel?: string;
    tone: ScheduleCalendarEventTone;
    note?: string;
    instructorName?: string;
}

/**
 * Minimum event contract required by the schedule calendar.
 *
 * Domain read models may pass richer objects. The generic calendar only relies
 * on these fields to group events by date, position them on the time grid and
 * render user-facing labels. Keep this type UI-focused and avoid leaking API
 * implementation details into the global component.
 */
export interface ScheduleCalendarEvent {
    uuid: string;
    type: string;
    date: string;
    startsAt: Date;
    startTime: string;
    endTime: string;
    title: string;
    subtitle?: string;
    status?: string;
    statusLabel?: string;
    tone: ScheduleCalendarEventTone;
    note?: string;
    instructorName?: string;
}

/**
 * Rendering mode used by event cards.
 *
 * `absolute` is used inside the desktop timeline where event position and height
 * are calculated from time. `list` is used for mobile day views where the main
 * concern is readability rather than spatial placement.
 */
export type ScheduleCalendarEventMode = 'absolute' | 'list';

/**
 * Small event detail displayed under a schedule card.
 *
 * The global calendar ships with a default details builder, but feature pages can
 * provide their own details when they want to show domain-specific metadata such
 * as a student, vehicle, location or room.
 */
export interface ScheduleCalendarEventDetail {
    label: string;
    value: string;
    className?: string;
}

/** Legend item contract rendered above schedule views. */
export interface ScheduleCalendarLegendItem {
    type: string;
    label: string;
}

/**
 * Optional extension points for domain actions and metadata.
 *
 * Actions are rendered inside an event card. This keeps the generic card reusable
 * while allowing pages such as instructor calendars to inject actions like
 * hiding a bookable lesson slot.
 */
export interface ScheduleCalendarRenderOptions<
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
> {
    renderEventActions?: (
        event: TEvent,
        mode: ScheduleCalendarEventMode,
    ) => ReactNode;
    getEventDetails?: (
        event: TEvent,
    ) => readonly ScheduleCalendarEventDetail[];
}
