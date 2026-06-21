import { cn } from '@/lib/cn';

import { scheduleCalendarHours } from '../constants';
import {
    formatScheduleCalendarDateParam,
    formatScheduleCalendarDayHeader,
} from '../date';
import { getScheduleCalendarBodyHeight } from '../time';
import type {
    ScheduleCalendarEvent,
    ScheduleCalendarRenderOptions,
} from '../types';
import { getScheduleCalendarEventKey } from '../utils';
import { ScheduleCalendarEmptySlotLayer } from './ScheduleCalendarEmptySlotLayer';
import { ScheduleCalendarEventCard } from './ScheduleCalendarEventCard';

interface ScheduleCalendarDayColumnProps<
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
> extends ScheduleCalendarRenderOptions<TEvent> {
    day: Date;
    events: readonly TEvent[];
    selectedDate: string;
}

/**
 * Renders one day column in a schedule timeline.
 *
 * Events are placed absolutely inside the column, so the parent grid can remain
 * simple while each card still reflects its real start time and duration. Empty
 * hour cells expose a hover-only action layer that feature modules can use to
 * open creation dialogs without polluting the generic calendar with domain code.
 */
export const ScheduleCalendarDayColumn = <
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
>({
    day,
    events,
    selectedDate,
    renderEventActions,
    renderEmptySlotAction,
    getEventDetails,
}: ScheduleCalendarDayColumnProps<TEvent>) => {
    const dayParam = formatScheduleCalendarDateParam(day);
    const isSelected = dayParam === selectedDate;

    return (
        <div className="min-w-0 border-l border-gray-100 first:border-l-0">
            <div
                className={cn(
                    'bg-card sticky top-0 z-20 border-b border-gray-100 px-3 py-2',
                    isSelected && 'text-primary',
                )}
            >
                <p className="truncate text-sm font-bold">
                    {formatScheduleCalendarDayHeader(day)}
                </p>
                <p className="text-muted-foreground text-xs">
                    {events.length} zdarzeń
                </p>
            </div>
            <div
                className="relative"
                style={{ height: `${getScheduleCalendarBodyHeight()}px` }}
            >
                <div className="pointer-events-none absolute inset-0 z-0">
                    {scheduleCalendarHours.slice(0, -1).map((hour) => (
                        <div
                            key={hour}
                            className="h-[72px] border-b border-gray-100"
                        />
                    ))}
                </div>

                <ScheduleCalendarEmptySlotLayer
                    day={day}
                    events={events}
                    renderEmptySlotAction={renderEmptySlotAction}
                />

                {events.map((event) => (
                    <ScheduleCalendarEventCard
                        key={getScheduleCalendarEventKey(event)}
                        event={event}
                        mode="absolute"
                        details={getEventDetails?.(event)}
                        actions={renderEventActions?.(event, 'absolute')}
                    />
                ))}
            </div>
        </div>
    );
};
