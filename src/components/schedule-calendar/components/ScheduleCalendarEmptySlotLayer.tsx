import type { ComponentProps, KeyboardEvent, ReactNode } from 'react';

import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

import { formatScheduleCalendarDateParam } from '../date';
import { handleScheduleCalendarKeyboardNavigation } from '../keyboard';
import {
    getScheduleCalendarEmptySlotRanges,
    getScheduleCalendarMinuteTop,
    parseScheduleTimeToMinutes,
    type ScheduleCalendarEmptySlotRange,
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

interface ScheduleCalendarEmptySlotTriggerProps extends Omit<
    ComponentProps<typeof Button>,
    'aria-label' | 'children' | 'size' | 'variant'
> {
    label?: string;
}

const getEmptySlotContext = (
    day: Date,
    range: ScheduleCalendarEmptySlotRange,
    isOccupied: boolean,
): ScheduleCalendarEmptySlot => ({
    day,
    date: formatScheduleCalendarDateParam(day),
    startTime: range.startTime,
    endTime: range.endTime,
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
    range: ScheduleCalendarEmptySlotRange,
): boolean => {
    return events.some(
        (event) =>
            isBlockingCalendarEvent(event) &&
            doesEventOverlapSlot(event, range.startMinutes, range.endMinutes),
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
    onKeyDown,
    ...props
}: ScheduleCalendarEmptySlotTriggerProps) => {
    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        onKeyDown?.(event);

        if (!event.defaultPrevented) {
            handleScheduleCalendarKeyboardNavigation(event);
        }
    };

    return (
        <Button
            type="button"
            variant="secondary"
            size="circle"
            className={cn(
                'border-primary/40 bg-background/95 text-primary hover:bg-primary hover:text-primary-foreground pointer-events-auto absolute top-1/2 left-1/2 size-8 -translate-x-1/2 -translate-y-1/2 border border-dashed opacity-0 shadow-sm backdrop-blur transition group-focus-within/empty-slot:scale-105 group-focus-within/empty-slot:opacity-100 group-hover/empty-slot:scale-105 group-hover/empty-slot:opacity-100',
                className,
            )}
            aria-label={label}
            data-schedule-calendar-keyboard-focus-target="true"
            onKeyDown={handleKeyDown}
            {...props}
        >
            <Plus className="size-4" aria-hidden="true" />
        </Button>
    );
};

/**
 * Interactive background layer for empty timeline cells.
 *
 * Event cards sit above this layer, so the plus button appears only where the
 * user points at unused grid space. The layer additionally skips any suggested
 * one-hour range that overlaps a blocking event. Availability backgrounds are
 * not blocking, which lets instructors create slots inside their working hours
 * while still hiding the create affordance over lessons, unavailable blocks and
 * existing slots.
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
            {getScheduleCalendarEmptySlotRanges().map((range) => {
                const isOccupied = isEmptySlotOccupied(events, range);
                const slot = getEmptySlotContext(day, range, isOccupied);

                if (isOccupied) return null;

                const emptySlotAction = renderEmptySlotAction(slot);
                if (!emptySlotAction) return null;

                return (
                    <div
                        key={`${slot.date}-${slot.startTime}`}
                        data-schedule-calendar-keyboard-item="true"
                        data-schedule-calendar-date={slot.date}
                        data-schedule-calendar-start-minutes={range.startMinutes}
                        className="group/empty-slot absolute inset-x-1 rounded-md transition-colors hover:bg-blue-100/25"
                        style={{
                            top: `${getScheduleCalendarMinuteTop(
                                range.startMinutes,
                            )}%`,
                            height: `${
                                getScheduleCalendarMinuteTop(
                                    range.visualEndMinutes,
                                ) -
                                getScheduleCalendarMinuteTop(range.startMinutes)
                            }%`,
                        }}
                    >
                        {emptySlotAction}
                    </div>
                );
            })}
        </div>
    );
};
