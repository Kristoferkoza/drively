import { CalendarX2 } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatScheduleCalendarDayLabel } from '../date';
import type {
    ScheduleCalendarEvent,
    ScheduleCalendarRenderOptions,
} from '../types';
import { getScheduleCalendarEventKey } from '../utils';
import { ScheduleCalendarEventCard } from './ScheduleCalendarEventCard';

interface ScheduleCalendarMobileDayViewProps<
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
> extends ScheduleCalendarRenderOptions<TEvent> {
    selectedDay: Date;
    events: readonly TEvent[];
    emptyTitle?: string;
    emptyDescription?: string;
}

/**
 * Mobile-first day view for the schedule calendar.
 *
 * Small screens do not have enough space for a precise week grid, so the same
 * events are rendered as readable cards for a single selected day.
 */
export const ScheduleCalendarMobileDayView = <
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
>({
    selectedDay,
    events,
    emptyTitle = 'Brak zdarzeń tego dnia',
    emptyDescription = 'Nie ma jeszcze wpisów w wybranym dniu.',
    renderEventActions,
    getEventDetails,
}: ScheduleCalendarMobileDayViewProps<TEvent>) => (
    <Card className="md:hidden">
        <CardHeader>
            <CardTitle>{formatScheduleCalendarDayLabel(selectedDay)}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
            {events.length > 0 ? (
                events.map((event) => (
                    <ScheduleCalendarEventCard
                        key={getScheduleCalendarEventKey(event)}
                        event={event}
                        mode="list"
                        details={getEventDetails?.(event)}
                        actions={renderEventActions?.(event, 'list')}
                    />
                ))
            ) : (
                <EmptyState
                    variant="compact"
                    icon={CalendarX2}
                    title={emptyTitle}
                    description={emptyDescription}
                />
            )}
        </CardContent>
    </Card>
);
