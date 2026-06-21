import type { ComponentProps, ReactNode } from 'react';

import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

import { scheduleCalendarHours } from '../constants';
import { formatScheduleCalendarDateParam } from '../date';
import {
    formatScheduleCalendarHour,
    getScheduleCalendarHourTop,
    parseScheduleTimeToMinutes,
} from '../time';
import type {
    ScheduleCalendarEmptySlot,
    ScheduleCalendarEvent,
} from '../types';

interface ScheduleCalendarEmptySlotLayerProps<
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
> {
    day: Date;
    events: readonly TEvent[];
    renderEmptySlotAction?: (slot: ScheduleCalendarEmptySlot) => ReactNode;
}

interface ScheduleCalendarEmptySlotTriggerProps
    extends Omit<
        ComponentProps<typeof Button>,
        'aria-label' | 'children' | 'size' | 'variant'
    > {
    label?: string;
}

const minutesFromHour = (hour: number): number => hour * 60;

const getEmptySlotContext = (
    day: Date,
    hour: number,
    isOccupied: boolean,
): ScheduleCalendarEmptySlot => ({
    day,
    date: formatScheduleCalendarDateParam(day),
    startTime: formatScheduleCalendarHour(hour),
    endTime: formatScheduleCalendarHour(hour + 1),
    isOccupied,
});

const isBlockingCalendarEvent = (event: ScheduleCalendarEvent): boolean =>
    event.isBlocking !== false;

const doesEventOverlapSlot = (
    event: ScheduleCalendarEvent,
    slotStartMinutes: number,
    slotEndMinutes: number,
): boolean => {
    const eventStartMinutes = parseScheduleTimeToMinutes(event.startTime);
    const eventEndMinutes = parseScheduleTimeToMinutes(event.endTime);

    return (
        eventStartMinutes < slotEndMinutes && eventEndMinutes > slotStartMinutes
    );
};

const isEmptySlotOccupied = (
    events: readonly ScheduleCalendarEvent[],
    hour: number,
): boolean => {
    const slotStartMinutes = minutesFromHour(hour);
    const slotEndMinutes = minutesFromHour(hour + 1);

    return events.some(
        (event) =>
            isBlockingCalendarEvent(event) &&
            doesEventOverlapSlot(event, slotStartMinutes, slotEndMinutes),
    );
};

/**
 * Compact trigger intended for empty timeline cells.
 *
 * The trigger remains invisible until the user hovers or focuses the hour cell.
 * Calendar feature modules can use it as a `DialogTrigger` child while keeping a
 * consistent visual affordance for creating new schedule items.
 */
export const ScheduleCalendarEmptySlotTrigger = ({
    label = 'Dodaj wpis w tym miejscu',
    className,
    ...props
}: ScheduleCalendarEmptySlotTriggerProps) => (
    <Button
        type="button"
        variant="secondary"
        size="circle"
        className={cn(
            'pointer-events-auto absolute top-1/2 left-1/2 size-8 -translate-x-1/2 -translate-y-1/2 border border-dashed border-primary/40 bg-background/95 text-primary opacity-0 shadow-sm backdrop-blur transition group-hover/empty-slot:opacity-100 group-focus-within/empty-slot:opacity-100 hover:bg-primary hover:text-primary-foreground',
            className,
        )}
        aria-label={label}
        {...props}
    >
        <Plus className="size-4" aria-hidden="true" />
    </Button>
);

/**
 * Interactive background layer for empty hour cells.
 *
 * Event cards sit above this layer, so the plus button appears only where the
 * user points at unused grid space. The layer additionally skips any hour that
 * overlaps a blocking event. Availability backgrounds are not blocking, which
 * lets instructors create slots inside their working hours while still hiding
 * the create affordance over lessons, unavailable blocks and existing slots.
 */
export const ScheduleCalendarEmptySlotLayer = <
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
>({
    day,
    events,
    renderEmptySlotAction,
}: ScheduleCalendarEmptySlotLayerProps<TEvent>) => {
    if (!renderEmptySlotAction) return null;

    return (
        <div className="absolute inset-0 z-[15]">
            {scheduleCalendarHours.slice(0, -1).map((hour) => {
                const isOccupied = isEmptySlotOccupied(events, hour);
                const slot = getEmptySlotContext(day, hour, isOccupied);

                if (isOccupied) return null;

                return (
                    <div
                        key={`${slot.date}-${slot.startTime}`}
                        className="group/empty-slot absolute inset-x-1 rounded-xl"
                        style={{
                            top: `${getScheduleCalendarHourTop(hour)}%`,
                            height: `${
                                getScheduleCalendarHourTop(hour + 1) -
                                getScheduleCalendarHourTop(hour)
                            }%`,
                        }}
                    >
                        {renderEmptySlotAction(slot)}
                    </div>
                );
            })}
        </div>
    );
};
