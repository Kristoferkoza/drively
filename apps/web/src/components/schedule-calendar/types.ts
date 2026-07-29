import type { ReactNode } from 'react';

import type { SCHEDULE_CALENDAR_VIEW_PARAM_VALUES } from './constants';

/** View the user selected in the URL: a single day or the whole week. */
export type ScheduleCalendarViewParam =
    (typeof SCHEDULE_CALENDAR_VIEW_PARAM_VALUES)[number];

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
 * Layout role used by the visual timeline.
 *
 * Regular events are clickable foreground cards. Background events are quieter
 * availability-style ranges that still open details, but should not compete
 * visually with concrete lessons, slots or unavailable blocks.
 */
export type ScheduleCalendarEventVisualRole =
    'event' | 'background' | 'background-overlay';

/**
 * Non-colour texture separating event kinds that share a tone.
 *
 * The mockup (`docs/design/02-kalendarz.html`) draws a proposal with a dashed
 * outline and an absence with a diagonal hatch, so neither depends on colour
 * alone (WCAG 2.2 SC 1.4.1). Tones cannot carry this: a proposal and an
 * unavailability may legitimately share one, and the same tone means something
 * else in the school-closures calendar. Domain pages map their own statuses
 * onto these generic patterns, exactly as they do for `visualRole`.
 */
export type ScheduleCalendarEventPattern = 'dashed' | 'hatched';

/**
 * Serializable event summary passed to interactive calendar overlays.
 *
 * The full `ScheduleCalendarEvent` may contain Date instances used by server
 * components to position events. Drawer details run on the client,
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
    /** Short event-kind label shown in compact cards and detail drawers. */
    kindLabel?: string;
    status?: string;
    statusLabel?: string;
    tone: ScheduleCalendarEventTone;
    note?: string;
    instructorName?: string;
    /** Owning school name, used by the aggregate ("Mój kalendarz") calendar. */
    schoolName?: string;
    /** Viewer role for this event, e.g. "Kursant" or "Instruktor". */
    roleLabel?: string;
    /** Human label of the event's source context (course or school grafik). */
    sourceLabel?: string;
    /** Whether the viewer can manage this event in its source context. */
    manageable?: boolean;
    /** Whether this event reserves time in the timeline grid. */
    isBlocking?: boolean;
    /** How this event should be layered in the visual timeline. */
    visualRole?: ScheduleCalendarEventVisualRole;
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
    /** Short event-kind label shown in compact cards and detail drawers. */
    kindLabel?: string;
    status?: string;
    statusLabel?: string;
    tone: ScheduleCalendarEventTone;
    note?: string;
    instructorName?: string;
    /** Owning school name, used by the aggregate ("Mój kalendarz") calendar. */
    schoolName?: string;
    /** Viewer role for this event, e.g. "Kursant" or "Instruktor". */
    roleLabel?: string;
    /** Human label of the event's source context (course or school grafik). */
    sourceLabel?: string;
    /** Whether the viewer can manage this event in its source context. */
    manageable?: boolean;
    /**
     * Marks events that should reserve time on the grid.
     *
     * Availability backgrounds usually set this to false, so users can still
     * create slots inside available working hours. Lessons, unavailable blocks
     * and existing bookable slots should keep it true to prevent duplicate
     * create actions from appearing over occupied time.
     */
    isBlocking?: boolean;
    /**
     * Controls whether the event is rendered as a foreground card, a quiet
     * timeline background or a narrower background overlay. Domain pages map
     * their own event types to this generic visual role before passing events
     * into the shared calendar.
     */
    visualRole?: ScheduleCalendarEventVisualRole;
    /**
     * Optional texture drawn on top of the tone, for kinds that must stay
     * distinguishable without colour (proposal, absence).
     */
    pattern?: ScheduleCalendarEventPattern;
}

/**
 * Rendering mode used by event cards.
 *
 * `absolute` is used inside the timeline where event position and height are
 * calculated from time. `list` is kept for integrations that still want a plain
 * stacked event list instead of a spatial day grid.
 */
export type ScheduleCalendarEventMode = 'absolute' | 'list';

/**
 * Empty one-hour segment rendered behind events in the visual schedule grid.
 *
 * Feature modules can use this contract to attach domain-specific create
 * actions to the empty background of the calendar. The global component only
 * knows about the date and time range; it does not decide whether the action
 * creates a lesson, bookable slot, room booking or future school event.
 */
export interface ScheduleCalendarEmptySlot {
    date: string;
    day: Date;
    startTime: string;
    endTime: string;
    /** Whether a blocking event already occupies this exact visual segment. */
    isOccupied?: boolean;
}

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

/**
 * Legend item contract rendered below visual schedule grids.
 *
 * `type` identifies the legend row and is used in filter URLs. `eventTypes` lets
 * one business-friendly legend item control one or many technical event types,
 * for example a shared "Niedostępność" item hiding both school and instructor
 * unavailable events in different calendar integrations.
 */
export interface ScheduleCalendarLegendItem {
    type: string;
    label: string;
    eventTypes?: readonly string[];
    /**
     * Turns the item into a read-only key for a card texture instead of a
     * filter. Statuses are not filterable event types, so a pattern item never
     * hides anything - it only tells the reader what the dashes and the hatch
     * mean.
     */
    pattern?: ScheduleCalendarEventPattern;
}

/**
 * Optional extension points for domain actions and metadata.
 *
 * Actions are rendered inside an event drawer, while empty-slot actions are
 * rendered behind the hour grid and usually expose a compact plus button. This
 * keeps the generic calendar reusable while allowing feature pages to inject
 * domain workflows such as creating bookable lesson slots.
 *
 * The two opt-in drag props (`isEventEditable` / `onEventDraftChange`) must
 * both be provided for any drag behaviour to activate. When absent the calendar
 * is byte-for-byte identical to its previous behaviour.
 */
export interface ScheduleCalendarRenderOptions<
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
> {
    renderEventActions?: (
        event: TEvent,
        mode: ScheduleCalendarEventMode,
    ) => ReactNode;
    renderEmptySlotAction?: (slot: ScheduleCalendarEmptySlot) => ReactNode;
    getEventDetails?: (event: TEvent) => readonly ScheduleCalendarEventDetail[];
    /** Returns true when the staff viewer may drag or resize this event. */
    isEventEditable?: (event: TEvent) => boolean;
    /**
     * Called on pointer-up after a drag or resize.
     *
     * The calendar never persists - the parent page owns the commit dialog.
     * Providing this callback (together with `isEventEditable`) activates the
     * pointer-capture layer on qualifying event cards.
     */
    onEventDraftChange?: (draft: ScheduleCalendarEventDraft) => void;
}

/**
 * Neutral change emitted by the calendar when an editable event is dragged or
 * resized. The shared component never persists; the wrapper owns commit + dialog.
 * Times are `HH:mm` on the event's own date (`event.date`).
 */
export interface ScheduleCalendarEventDraft {
    event: ScheduleCalendarEvent;
    mode: 'move' | 'resize';
    newStartTime: string;
    newEndTime: string;
}
