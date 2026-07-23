import { parseScheduleTimeToMinutes } from './time';
import type { ScheduleCalendarEvent } from './types';

const MINIMUM_COLLISION_DURATION_MINUTES = 30;

interface ScheduleCalendarEventInterval<TEvent extends ScheduleCalendarEvent> {
    event: TEvent;
    startMinutes: number;
    endMinutes: number;
    order: number;
}

export interface ScheduleCalendarEventCollisionLayout<
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
> {
    event: TEvent;
    columnIndex: number;
    columnCount: number;
    isColliding: boolean;
    /**
     * Marks layouts where cards become narrow enough that the UI should use
     * additional non-color cues instead of relying on side-by-side placement
     * alone.
     */
    isCrowded: boolean;
}

const getScheduleCalendarEventVisualRole = (
    event: ScheduleCalendarEvent,
): NonNullable<ScheduleCalendarEvent['visualRole']> =>
    event.visualRole ?? 'event';

/**
 * Only foreground cards are split into collision columns.
 *
 * Availability backgrounds intentionally keep their full-width layer because
 * they communicate schedule context rather than a concrete competing booking.
 */
export const isScheduleCalendarEventCollisionCandidate = (
    event: ScheduleCalendarEvent,
): boolean => getScheduleCalendarEventVisualRole(event) === 'event';

const getScheduleCalendarEventInterval = <TEvent extends ScheduleCalendarEvent>(
    event: TEvent,
    order: number,
): ScheduleCalendarEventInterval<TEvent> => {
    const startMinutes = parseScheduleTimeToMinutes(event.startTime);
    const parsedEndMinutes = parseScheduleTimeToMinutes(event.endTime);
    const endMinutes = Math.max(
        startMinutes + MINIMUM_COLLISION_DURATION_MINUTES,
        parsedEndMinutes,
    );

    return { event, startMinutes, endMinutes, order };
};

const compareScheduleCalendarEventIntervals = <
    TEvent extends ScheduleCalendarEvent,
>(
    first: ScheduleCalendarEventInterval<TEvent>,
    second: ScheduleCalendarEventInterval<TEvent>,
): number =>
    first.startMinutes - second.startMinutes || first.order - second.order;

const layoutScheduleCalendarCollisionGroup = <
    TEvent extends ScheduleCalendarEvent,
>(
    group: readonly ScheduleCalendarEventInterval<TEvent>[],
): ScheduleCalendarEventCollisionLayout<TEvent>[] => {
    const columnEndMinutes = new Map<number, number>();
    const assignments: Array<{
        event: TEvent;
        columnIndex: number;
    }> = [];

    for (const interval of group) {
        let selectedColumnIndex: number | undefined;

        for (const [columnIndex, endMinutes] of columnEndMinutes) {
            if (endMinutes <= interval.startMinutes) {
                selectedColumnIndex = columnIndex;
                break;
            }
        }

        const columnIndex = selectedColumnIndex ?? columnEndMinutes.size;
        columnEndMinutes.set(columnIndex, interval.endMinutes);
        assignments.push({ event: interval.event, columnIndex });
    }

    const columnCount = Math.max(columnEndMinutes.size, 1);

    return assignments.map((assignment) => ({
        event: assignment.event,
        columnIndex: assignment.columnIndex,
        columnCount,
        isColliding: columnCount > 1,
        isCrowded: columnCount >= 3,
    }));
};

/**
 * Returns per-event collision columns for one day timeline.
 *
 * Events that overlap in time share one connected collision group. Back-to-back
 * events, for example 08:00-09:00 and 09:00-10:00, stay full width. When a
 * group contains overlapping cards, each foreground card gets a column index
 * and all cards in that connected group receive the same column count so the
 * visual layout remains stable while scanning down the day.
 */
export const getScheduleCalendarEventCollisionLayouts = <
    TEvent extends ScheduleCalendarEvent,
>(
    events: readonly TEvent[],
): Array<ScheduleCalendarEventCollisionLayout<TEvent>> => {
    const defaultLayouts = new Map<
        TEvent,
        ScheduleCalendarEventCollisionLayout<TEvent>
    >();

    for (const event of events) {
        defaultLayouts.set(event, {
            event,
            columnIndex: 0,
            columnCount: 1,
            isColliding: false,
            isCrowded: false,
        });
    }

    const intervals = events
        .filter(isScheduleCalendarEventCollisionCandidate)
        .map((event, order) => getScheduleCalendarEventInterval(event, order))
        .sort(compareScheduleCalendarEventIntervals);

    let currentGroup: Array<ScheduleCalendarEventInterval<TEvent>> = [];
    let currentGroupEndMinutes = 0;

    const applyCurrentGroup = () => {
        if (currentGroup.length === 0) return;

        for (const layout of layoutScheduleCalendarCollisionGroup(
            currentGroup,
        )) {
            defaultLayouts.set(layout.event, layout);
        }

        currentGroup = [];
        currentGroupEndMinutes = 0;
    };

    for (const interval of intervals) {
        if (currentGroup.length === 0) {
            currentGroup = [interval];
            currentGroupEndMinutes = interval.endMinutes;
            continue;
        }

        if (interval.startMinutes < currentGroupEndMinutes) {
            currentGroup.push(interval);
            currentGroupEndMinutes = Math.max(
                currentGroupEndMinutes,
                interval.endMinutes,
            );
            continue;
        }

        applyCurrentGroup();
        currentGroup = [interval];
        currentGroupEndMinutes = interval.endMinutes;
    }

    applyCurrentGroup();

    return events.map((event) => {
        const layout = defaultLayouts.get(event);

        if (layout) return layout;

        return {
            event,
            columnIndex: 0,
            columnCount: 1,
            isColliding: false,
            isCrowded: false,
        };
    });
};

/**
 * Wskaźnik nakładania się wpisów. Bramkowany przez `isColliding` (dwa wpisy), a
 * nie `isCrowded` (trzy i więcej): podwójna rezerwacja tego samego instruktora
 * lub pojazdu to najczęstszy realny konflikt w grafiku, a przy zawężonym kafelku
 * i cieniu jako jedynych sygnałach jest niewidoczna dla czytnika ekranu i łatwa
 * do przeoczenia na gęstym dniu (WCAG 2.2 SC 1.4.1).
 */
export const getScheduleCalendarEventCollisionLabel = ({
    columnIndex,
    columnCount,
    isColliding,
}: Pick<
    ScheduleCalendarEventCollisionLayout,
    'columnIndex' | 'columnCount' | 'isColliding'
>): string | undefined => {
    if (!isColliding) return undefined;

    return `${columnIndex + 1}/${columnCount}`;
};

export const getScheduleCalendarEventCollisionDescription = ({
    columnIndex,
    columnCount,
    isColliding,
}: Pick<
    ScheduleCalendarEventCollisionLayout,
    'columnIndex' | 'columnCount' | 'isColliding'
>): string | undefined => {
    if (!isColliding) return undefined;

    return `Nakładający się wpis ${columnIndex + 1} z ${columnCount}.`;
};
