import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import {
    formatScheduleCalendarDateParam,
    formatScheduleCalendarWeekRange,
} from '../date';
import type {
    ScheduleCalendarEvent,
    ScheduleCalendarRenderOptions,
} from '../types';
import { getScheduleCalendarEventsForDate } from '../utils';
import { ScheduleCalendarDayColumn } from './ScheduleCalendarDayColumn';
import { ScheduleCalendarTimeline } from './ScheduleCalendarTimeline';

interface ScheduleCalendarDesktopWeekViewProps<
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
> extends ScheduleCalendarRenderOptions<TEvent> {
    days: readonly Date[];
    groupedEvents: Map<string, TEvent[]>;
    selectedDate: string;
    title?: string;
}

/**
 * Desktop and tablet week view for schedule-style calendars.
 *
 * The grid is horizontally scrollable and keeps the hour rail aligned with all
 * date columns. It intentionally starts at `md` width; mobile devices use the
 * dedicated day view instead.
 */
export const ScheduleCalendarDesktopWeekView = <
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
>({
    days,
    groupedEvents,
    selectedDate,
    title = formatScheduleCalendarWeekRange(days),
    renderEventActions,
    getEventDetails,
}: ScheduleCalendarDesktopWeekViewProps<TEvent>) => (
    <Card className="hidden overflow-hidden md:block">
        <CardHeader>
            <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
            <ScheduleCalendarTimeline columnsClassName="grid grid-cols-[72px_repeat(7,minmax(120px,1fr))]">
                {days.map((day) => (
                    <ScheduleCalendarDayColumn
                        key={formatScheduleCalendarDateParam(day)}
                        day={day}
                        events={getScheduleCalendarEventsForDate(
                            groupedEvents,
                            day,
                        )}
                        selectedDate={selectedDate}
                        renderEventActions={renderEventActions}
                        getEventDetails={getEventDetails}
                    />
                ))}
            </ScheduleCalendarTimeline>
        </CardContent>
    </Card>
);
