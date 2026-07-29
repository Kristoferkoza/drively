import { CalendarX2, EyeOff } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';

import { formatScheduleCalendarDayLabel } from '../date';
import type {
    ScheduleCalendarEvent,
    ScheduleCalendarRenderOptions,
} from '../types';
import { formatScheduleCalendarHiddenEventCount } from '../utils';
import { ScheduleCalendarDayColumn } from './ScheduleCalendarDayColumn';
import { ScheduleCalendarTimeline } from './ScheduleCalendarTimeline';

interface ScheduleCalendarMobileDayViewProps<
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
> extends ScheduleCalendarRenderOptions<TEvent> {
    selectedDay: Date;
    selectedDate: string;
    events: readonly TEvent[];
    occupancyEvents: readonly TEvent[];
    emptyTitle?: string;
    emptyDescription?: string;
    filterA11ySummary?: string;
    /**
     * True when this view is only the narrow-screen fallback, so CSS must hide
     * it above `md`. False when the user asked for the day view outright and it
     * should stay on screen at every width.
     */
    isBreakpointScoped?: boolean;
}

/**
 * Single-day timeline for the schedule calendar.
 *
 * Earlier versions rendered the selected day as a plain list, but that removed
 * the main benefit of a calendar: users could not visually compare where a block
 * starts, ends and how long it lasts. The day view keeps the hour rail and a
 * single day column so event height still communicates duration.
 *
 * It serves two callers: the automatic narrow-screen layout and the explicit
 * "Dzień" view, which a school with a dozen instructors wants on a wide screen
 * too - there a seventh of the width strangles the day the user came to read.
 */
export const ScheduleCalendarMobileDayView = <
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
>({
    selectedDay,
    selectedDate,
    events,
    occupancyEvents,
    emptyTitle = 'Brak zdarzeń tego dnia',
    emptyDescription = 'Nie ma jeszcze wpisów w wybranym dniu.',
    filterA11ySummary,
    isBreakpointScoped = true,
    renderEventActions,
    renderEmptySlotAction,
    getEventDetails,
    isEventEditable,
    onEventDraftChange,
}: ScheduleCalendarMobileDayViewProps<TEvent>) => {
    const hiddenEventsCount = Math.max(
        occupancyEvents.length - events.length,
        0,
    );
    const hasOnlyHiddenEvents = events.length === 0 && hiddenEventsCount > 0;

    return (
        <Card
            className={cn(
                'bg-card border-border overflow-hidden rounded-md',
                isBreakpointScoped && 'md:hidden',
            )}
        >
            <CardContent className="p-0">
                <ScheduleCalendarTimeline
                    columnsClassName="grid grid-cols-[60px_minmax(0,1fr)]"
                    minWidthClassName="min-w-0"
                    hourRailClassName="text-[11px]"
                    ariaLabel="Dzienna oś czasu kalendarza"
                    shortcutDate={selectedDate}
                    filterA11ySummary={filterA11ySummary}
                >
                    <ScheduleCalendarDayColumn
                        day={selectedDay}
                        events={events}
                        occupancyEvents={occupancyEvents}
                        selectedDate={selectedDate}
                        renderEventActions={renderEventActions}
                        renderEmptySlotAction={renderEmptySlotAction}
                        getEventDetails={getEventDetails}
                        isEventEditable={isEventEditable}
                        onEventDraftChange={onEventDraftChange}
                    />
                </ScheduleCalendarTimeline>
                {events.length === 0 ? (
                    <div className="border-t p-4">
                        <EmptyState
                            variant="compact"
                            icon={hasOnlyHiddenEvents ? EyeOff : CalendarX2}
                            title={
                                hasOnlyHiddenEvents
                                    ? 'Wpisy są ukryte przez legendę'
                                    : emptyTitle
                            }
                            description={
                                hasOnlyHiddenEvents
                                    ? `${formatScheduleCalendarHiddenEventCount(
                                          hiddenEventsCount,
                                      )} w wybranym dniu. Zmień legendę, żeby ponownie je zobaczyć.`
                                    : emptyDescription
                            }
                        />
                    </div>
                ) : null}
                <p className="sr-only">
                    {formatScheduleCalendarDayLabel(selectedDay)}
                </p>
            </CardContent>
        </Card>
    );
};
