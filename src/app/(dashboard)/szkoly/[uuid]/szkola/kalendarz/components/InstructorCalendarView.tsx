import type { ReactNode } from 'react';

import { CalendarX2 } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { cn } from '@/lib/cn';

import type { SchoolCalendarEvent } from '../../../lib/calendar-schemas';
import {
    formatCalendarDateParam,
    formatCalendarDayHeader,
    formatCalendarDayLabel,
    formatCalendarWeekRange,
} from '../lib/calendar-date';
import { calendarHours, getCalendarBodyHeight } from '../lib/calendar-layout';
import { CalendarEventCard } from './CalendarEventCard';

const groupEventsByDate = (
    events: readonly SchoolCalendarEvent[],
): Map<string, SchoolCalendarEvent[]> => {
    const grouped = new Map<string, SchoolCalendarEvent[]>();

    for (const event of events) {
        const dateEvents = grouped.get(event.date) ?? [];
        dateEvents.push(event);
        grouped.set(event.date, dateEvents);
    }

    return grouped;
};

const getEventsForDate = (
    groupedEvents: Map<string, SchoolCalendarEvent[]>,
    date: Date,
): SchoolCalendarEvent[] =>
    groupedEvents.get(formatCalendarDateParam(date)) ?? [];

const getCalendarEventKey = (event: SchoolCalendarEvent): string =>
    `${event.type}-${event.uuid}-${event.startsAt.toISOString()}`;

interface DayColumnProps {
    day: Date;
    events: SchoolCalendarEvent[];
    selectedDate: string;
    schoolUuid: string;
    canManageBookableSlots: boolean;
}

const DayColumn = ({
    day,
    events,
    selectedDate,
    schoolUuid,
    canManageBookableSlots,
}: DayColumnProps) => {
    const dayParam = formatCalendarDateParam(day);
    const isSelected = dayParam === selectedDate;

    return (
        <div className="min-w-0 border-l border-gray-100 first:border-l-0">
            <div
                className={cn(
                    'bg-card sticky top-0 z-10 border-b border-gray-100 px-3 py-2',
                    isSelected && 'text-primary',
                )}
            >
                <p className="truncate text-sm font-bold">
                    {formatCalendarDayHeader(day)}
                </p>
                <p className="text-muted-foreground text-xs">
                    {events.length} zdarzeń
                </p>
            </div>
            <div
                className="relative"
                style={{ height: `${getCalendarBodyHeight()}px` }}
            >
                <div className="pointer-events-none absolute inset-0">
                    {calendarHours.slice(0, -1).map((hour) => (
                        <div
                            key={hour}
                            className="h-[72px] border-b border-gray-100"
                        />
                    ))}
                </div>

                {events.map((event) => (
                    <CalendarEventCard
                        key={getCalendarEventKey(event)}
                        event={event}
                        mode="absolute"
                        schoolUuid={schoolUuid}
                        canManageBookableSlots={canManageBookableSlots}
                    />
                ))}
            </div>
        </div>
    );
};

interface CalendarTimelineProps {
    children: ReactNode;
    columnsClassName: string;
}

const CalendarTimeline = ({
    children,
    columnsClassName,
}: CalendarTimelineProps) => (
    <div className="overflow-x-auto">
        <div className={cn('min-w-[960px]', columnsClassName)}>
            <div className="border-r border-gray-100">
                <div className="bg-card sticky top-0 z-10 h-[57px] border-b border-gray-100" />
                <div style={{ height: `${getCalendarBodyHeight()}px` }}>
                    {calendarHours.slice(0, -1).map((hour) => (
                        <div
                            key={hour}
                            className="text-muted-foreground h-[72px] border-b border-gray-100 pr-2 text-right text-xs"
                        >
                            {String(hour).padStart(2, '0')}:00
                        </div>
                    ))}
                </div>
            </div>
            {children}
        </div>
    </div>
);

interface MobileDayViewProps {
    selectedDay: Date;
    events: SchoolCalendarEvent[];
    schoolUuid: string;
    canManageBookableSlots: boolean;
}

const MobileDayView = ({
    selectedDay,
    events,
    schoolUuid,
    canManageBookableSlots,
}: MobileDayViewProps) => (
    <Card className="md:hidden">
        <CardHeader>
            <CardTitle>{formatCalendarDayLabel(selectedDay)}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
            {events.length > 0 ? (
                events.map((event) => (
                    <CalendarEventCard
                        key={getCalendarEventKey(event)}
                        event={event}
                        mode="list"
                        schoolUuid={schoolUuid}
                        canManageBookableSlots={canManageBookableSlots}
                    />
                ))
            ) : (
                <EmptyState
                    variant="compact"
                    icon={CalendarX2}
                    title="Brak zdarzeń tego dnia"
                    description="Nie ma jeszcze lekcji, slotów ani wyjątków dostępności w wybranym dniu."
                />
            )}
        </CardContent>
    </Card>
);

interface DesktopWeekViewProps {
    days: Date[];
    groupedEvents: Map<string, SchoolCalendarEvent[]>;
    selectedDate: string;
    schoolUuid: string;
    canManageBookableSlots: boolean;
}

const DesktopWeekView = ({
    days,
    groupedEvents,
    selectedDate,
    schoolUuid,
    canManageBookableSlots,
}: DesktopWeekViewProps) => (
    <Card className="hidden overflow-hidden md:block">
        <CardHeader>
            <CardTitle>{formatCalendarWeekRange(days)}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
            <CalendarTimeline columnsClassName="grid grid-cols-[72px_repeat(7,minmax(120px,1fr))]">
                {days.map((day) => (
                    <DayColumn
                        key={formatCalendarDateParam(day)}
                        day={day}
                        events={getEventsForDate(groupedEvents, day)}
                        selectedDate={selectedDate}
                        schoolUuid={schoolUuid}
                        canManageBookableSlots={canManageBookableSlots}
                    />
                ))}
            </CalendarTimeline>
        </CardContent>
    </Card>
);

interface InstructorCalendarViewProps {
    schoolUuid: string;
    selectedDay: Date;
    weekDays: Date[];
    selectedDate: string;
    events: SchoolCalendarEvent[];
    canManageBookableSlots: boolean;
}

export const InstructorCalendarView = ({
    schoolUuid,
    selectedDay,
    weekDays,
    selectedDate,
    events,
    canManageBookableSlots,
}: InstructorCalendarViewProps) => {
    const groupedEvents = groupEventsByDate(events);
    const selectedDayEvents = getEventsForDate(groupedEvents, selectedDay);

    return (
        <div className="space-y-4">
            <MobileDayView
                selectedDay={selectedDay}
                events={selectedDayEvents}
                schoolUuid={schoolUuid}
                canManageBookableSlots={canManageBookableSlots}
            />
            <DesktopWeekView
                days={weekDays}
                groupedEvents={groupedEvents}
                selectedDate={selectedDate}
                schoolUuid={schoolUuid}
                canManageBookableSlots={canManageBookableSlots}
            />
        </div>
    );
};
