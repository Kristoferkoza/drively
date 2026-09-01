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
import { ScheduleCalendarNowLine } from './ScheduleCalendarNowLine';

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
    isEventEditable,
    onEventDraftChange,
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
                'border-border min-w-0 border-l first:border-l-0',
                isSelected && 'bg-blue-600/8',
            )}
            role="group"
            aria-label={dayAriaLabel}
            aria-current={isSelected ? 'date' : undefined}
        >
            <div
                className={cn(
                    'border-border sticky top-0 z-30 h-16 border-b px-3 py-2',
                    // The header is sticky, so events scroll underneath it and
                    // its background has to stay opaque. Both backgrounds live
                    // in one ternary because twMerge keeps only the last of two
                    // conflicting bg-* classes, which is how bg-card got lost.
                    isSelected
                        ? 'bg-surface-selected border-blue-600/20'
                        : 'bg-card',
                )}
            >
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <p
                            className={cn(
                                'text-muted-foreground truncate text-xs font-bold tracking-wide uppercase',
                                isSelected && 'text-info-text',
                            )}
                        >
                            {weekdayLabel}
                        </p>
                        <p className="truncate text-base leading-tight font-bold">
                            {dayMonthLabel}
                        </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                        {isToday && (
                            <span className="text-xxs rounded-full bg-blue-600 px-2 py-0.5 font-bold text-white">
                                dziś
                            </span>
                        )}
                        <span
                            className={cn(
                                'text-xxs text-muted-foreground bg-muted rounded-full px-2 py-0.5 font-bold',
                                isSelected && 'text-info-text bg-blue-600/10',
                            )}
                        >
                            <span aria-hidden="true">{events.length}</span>
                            <span className="sr-only">
                                {formatScheduleCalendarVisibleEventCount(
                                    events.length,
                                )}
                            </span>
                        </span>
                        {hiddenEventCount > 0 && (
                            <span className="sr-only">
                                ,{' '}
                                {formatScheduleCalendarHiddenEventCount(
                                    hiddenEventCount,
                                )}
                            </span>
                        )}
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
                            className="border-border/70 h-18 border-b"
                        />
                    ))}
                </div>

                <ScheduleCalendarEmptySlotLayer
                    day={day}
                    events={occupancyEvents}
                    renderEmptySlotAction={renderEmptySlotAction}
                />

                {isToday && <ScheduleCalendarNowLine />}

                {eventLayouts.map((eventLayout) => (
                    <ScheduleCalendarEventCard
                        key={getScheduleCalendarEventKey(eventLayout.event)}
                        event={eventLayout.event}
                        collisionLayout={eventLayout}
                        details={getEventDetails?.(eventLayout.event)}
                        actions={renderEventActions?.(eventLayout.event)}
                        isEditable={
                            isEventEditable?.(eventLayout.event) ?? false
                        }
                        onDraftChange={onEventDraftChange}
                    />
                ))}
            </div>
        </div>
    );
};
