import { CalendarX2 } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Card, CardContent } from '@/components/ui/card';

import { formatScheduleCalendarDayLabel } from '../date';
import type {
    ScheduleCalendarEvent,
    ScheduleCalendarRenderOptions,
} from '../types';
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
}

/**
 * Mobile day timeline for the schedule calendar.
 *
 * Earlier versions rendered the selected day as a plain list, but that removed
 * the main benefit of a calendar: users could not visually compare where a block
 * starts, ends and how long it lasts. The mobile view now keeps the hour rail and
 * a single day column so event height still communicates duration on narrow
 * screens.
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
    renderEventActions,
    renderEmptySlotAction,
    getEventDetails,
}: ScheduleCalendarMobileDayViewProps<TEvent>) => (
    <Card className="overflow-hidden rounded-md border-gray-200 bg-card shadow-sm md:hidden">
        <CardContent className="p-0">
            <ScheduleCalendarTimeline
                columnsClassName="grid grid-cols-[60px_minmax(0,1fr)]"
                minWidthClassName="min-w-0"
                hourRailClassName="text-[11px]"
                ariaLabel="Dzienna oś czasu kalendarza"
                shortcutDate={selectedDate}
            >
                <ScheduleCalendarDayColumn
                    day={selectedDay}
                    events={events}
                    occupancyEvents={occupancyEvents}
                    selectedDate={selectedDate}
                    renderEventActions={renderEventActions}
                    renderEmptySlotAction={renderEmptySlotAction}
                    getEventDetails={getEventDetails}
                />
            </ScheduleCalendarTimeline>
            {events.length === 0 ? (
                <div className="border-t p-4">
                    <EmptyState
                        variant="compact"
                        icon={CalendarX2}
                        title={emptyTitle}
                        description={emptyDescription}
                    />
                </div>
            ) : null}
            <p className="sr-only">
                {formatScheduleCalendarDayLabel(selectedDay)}
            </p>
        </CardContent>
    </Card>
);
