import type { ReactNode } from 'react';

import type {
    SCHEDULE_CALENDAR_EVENT_TONES,
    SCHEDULE_CALENDAR_VIEW_PARAM_VALUES,
} from './constants';

export type ScheduleCalendarViewParam =
    (typeof SCHEDULE_CALENDAR_VIEW_PARAM_VALUES)[number];

// A tone, not a class name: the page says what an event means and the calendar
// decides how it looks.
export type ScheduleCalendarEventTone =
    (typeof SCHEDULE_CALENDAR_EVENT_TONES)[number];

// A background range still opens its details, it just must not compete with a
// concrete lesson, slot or unavailable block.
export type ScheduleCalendarEventVisualRole =
    'event' | 'background' | 'background-overlay';

// A texture, so a proposal and an absence do not depend on colour alone
// (WCAG 2.2 SC 1.4.1). The tone cannot carry it: those two may share one.
export type ScheduleCalendarEventPattern = 'dashed' | 'hatched';

// String-only, because the full event carries `Date` instances a server
// component uses for positioning and the drawer runs on the client.
export interface ScheduleCalendarEventSummary {
    uuid: string;
    type: string;
    date: string;
    startTime: string;
    endTime: string;
    title: string;
    subtitle?: string;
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
    manageable?: boolean;
    isBlocking?: boolean;
    visualRole?: ScheduleCalendarEventVisualRole;
}

// The minimum the calendar needs. A domain read model may pass more; keep this
// type UI-facing so no API detail leaks into the shared component.
export interface ScheduleCalendarEvent {
    uuid: string;
    type: string;
    date: string;
    startsAt: Date;
    startTime: string;
    endTime: string;
    title: string;
    subtitle?: string;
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
    manageable?: boolean;
    // Reserves the time on the grid. An availability background sets it false
    // so slots can still be created inside working hours.
    isBlocking?: boolean;
    visualRole?: ScheduleCalendarEventVisualRole;
    pattern?: ScheduleCalendarEventPattern;
}

// The background segment a feature module hangs its own create action on. The
// calendar knows the date and the range, never what the action creates.
export interface ScheduleCalendarEmptySlot {
    date: string;
    day: Date;
    startTime: string;
    endTime: string;
    isOccupied?: boolean;
}

// The calendar ships a default details builder; a page may pass its own.
export interface ScheduleCalendarEventDetail {
    label: string;
    value: string;
    className?: string;
}

// `type` is the filter key in the URL; `eventTypes` lets one legend row hide
// several technical types, such as school and instructor unavailability.
export interface ScheduleCalendarLegendItem {
    type: string;
    label: string;
    eventTypes?: readonly string[];
    // A read-only key for a texture rather than a filter: a status is not a
    // filterable event type, so this row hides nothing.
    pattern?: ScheduleCalendarEventPattern;
}

// Both drag props must be given together for any drag behaviour to activate.
export interface ScheduleCalendarRenderOptions<
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
> {
    renderEventActions?: (event: TEvent) => ReactNode;
    renderEmptySlotAction?: (slot: ScheduleCalendarEmptySlot) => ReactNode;
    getEventDetails?: (event: TEvent) => readonly ScheduleCalendarEventDetail[];
    /** Returns true when the staff viewer may drag or resize this event. */
    isEventEditable?: (event: TEvent) => boolean;
    // Called on pointer-up. The calendar never persists: the page owns the
    // commit dialog, and this callback arms the pointer-capture layer.
    onEventDraftChange?: (draft: ScheduleCalendarEventDraft) => void;
}

// Times are `HH:mm` on the event's own date.
export interface ScheduleCalendarEventDraft {
    event: ScheduleCalendarEvent;
    mode: 'move' | 'resize';
    newStartTime: string;
    newEndTime: string;
}
