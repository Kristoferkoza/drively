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

// A plain list removed the main benefit of a calendar: nobody could compare
// where a block starts, ends and how long it lasts. The hour rail and a single
// day column keep event height meaningful. Two callers: the automatic narrow
// layout, and the explicit day view a school with a dozen instructors wants on
// a wide screen, where a seventh of the width strangles the day.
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
                {events.length === 0 && (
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
                )}
                <p className="sr-only">
                    {formatScheduleCalendarDayLabel(selectedDay)}
                </p>
            </CardContent>
        </Card>
    );
};
