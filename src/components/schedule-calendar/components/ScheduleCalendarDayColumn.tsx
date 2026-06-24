import { cn } from '@/lib/cn';

import { scheduleCalendarHours } from '../constants';
import {
    formatScheduleCalendarDateParam,
    formatScheduleCalendarDayMonthHeader,
    formatScheduleCalendarWeekdayHeader,
} from '../date';
import { getScheduleCalendarEventCollisionLayouts } from '../layout';
import { getScheduleCalendarBodyHeight } from '../time';
import type {
    ScheduleCalendarEvent,
    ScheduleCalendarRenderOptions,
} from '../types';
import {
    formatScheduleCalendarHiddenEventCount,
    formatScheduleCalendarVisibleEventCount,
    getScheduleCalendarDayA11yLabel,
    getScheduleCalendarEventKey,
} from '../utils';
import { ScheduleCalendarEmptySlotLayer } from './ScheduleCalendarEmptySlotLayer';
import { ScheduleCalendarEventCard } from './ScheduleCalendarEventCard';

interface ScheduleCalendarDayColumnProps<
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
> extends ScheduleCalendarRenderOptions<TEvent> {
    day: Date;
    events: readonly TEvent[];
    occupancyEvents?: readonly TEvent[];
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
    occupancyEvents = events,
    selectedDate,
    renderEventActions,
    renderEmptySlotAction,
    getEventDetails,
}: ScheduleCalendarDayColumnProps<TEvent>) => {
    const dayParam = formatScheduleCalendarDateParam(day);
    const todayParam = formatScheduleCalendarDateParam(new Date());
    const isSelected = dayParam === selectedDate;
    const isToday = dayParam === todayParam;
    const weekdayLabel = formatScheduleCalendarWeekdayHeader(day);
    const dayMonthLabel = formatScheduleCalendarDayMonthHeader(day);
    const totalEventCount = occupancyEvents.length;
    const hiddenEventCount = Math.max(totalEventCount - events.length, 0);
    const dayAriaLabel = getScheduleCalendarDayA11yLabel({
        dayLabel: `${weekdayLabel}, ${dayMonthLabel}`,
        visibleEventCount: events.length,
        totalEventCount,
    });
    const eventLayouts = getScheduleCalendarEventCollisionLayouts(events);

    return (
        <div
            className={cn(
                'min-w-0 border-l border-gray-100 first:border-l-0',
                isSelected && 'bg-blue-100/20',
            )}
            role="group"
            aria-label={dayAriaLabel}
            aria-current={isSelected ? 'date' : undefined}
        >
            <div
                className={cn(
                    'sticky top-0 z-30 h-16 border-b border-gray-100 bg-card px-3 py-2',
                    isSelected && 'border-blue-600/20 bg-blue-100',
                )}
            >
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <p
                            className={cn(
                                'truncate text-xs font-bold uppercase tracking-wide text-muted-foreground',
                                isSelected && 'text-blue-600',
                            )}
                        >
                            {weekdayLabel}
                        </p>
                        <p className="truncate text-base font-bold leading-tight">
                            {dayMonthLabel}
                        </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                        {isToday ? (
                            <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xxs font-bold text-white">
                                dziś
                            </span>
                        ) : null}
                        <span
                            className={cn(
                                'rounded-full bg-gray-100 px-2 py-0.5 text-xxs font-bold text-muted-foreground',
                                isSelected && 'bg-white/70 text-blue-600',
                            )}
                        >
                            <span aria-hidden="true">{events.length}</span>
                            <span className="sr-only">
                                {formatScheduleCalendarVisibleEventCount(
                                    events.length,
                                )}
                            </span>
                        </span>
                        {hiddenEventCount > 0 ? (
                            <span className="sr-only">
                                ,{' '}
                                {formatScheduleCalendarHiddenEventCount(
                                    hiddenEventCount,
                                )}
                            </span>
                        ) : null}
                    </div>
                </div>
            </div>
            <div
                className="relative"
                style={{ height: `${getScheduleCalendarBodyHeight()}px` }}
            >
                <div className="pointer-events-none absolute inset-0 z-0">
                    {scheduleCalendarHours.slice(0, -1).map((hour) => (
                        <div
                            key={hour}
                            className="h-18 border-b border-gray-100/80"
                        />
                    ))}
                </div>

                <ScheduleCalendarEmptySlotLayer
                    day={day}
                    events={occupancyEvents}
                    renderEmptySlotAction={renderEmptySlotAction}
                />

                {eventLayouts.map((eventLayout) => (
                    <ScheduleCalendarEventCard
                        key={getScheduleCalendarEventKey(eventLayout.event)}
                        event={eventLayout.event}
                        mode="absolute"
                        collisionLayout={eventLayout}
                        details={getEventDetails?.(eventLayout.event)}
                        actions={renderEventActions?.(
                            eventLayout.event,
                            'absolute',
                        )}
                    />
                ))}
            </div>
        </div>
    );
};
