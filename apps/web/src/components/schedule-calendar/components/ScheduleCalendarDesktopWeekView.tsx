import { Card, CardContent } from '@/components/ui/card';

import { formatScheduleCalendarDateParam } from '../date';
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
    occupancyGroupedEvents: Map<string, TEvent[]>;
    selectedDate: string;
    filterA11ySummary?: string;
}

/** Mobile uses the same timeline with one selected day column instead of the whole week. */
export const ScheduleCalendarDesktopWeekView = <
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
>({
    days,
    groupedEvents,
    occupancyGroupedEvents,
    selectedDate,
    filterA11ySummary,
    renderEventActions,
    renderEmptySlotAction,
    getEventDetails,
    isEventEditable,
    onEventDraftChange,
}: ScheduleCalendarDesktopWeekViewProps<TEvent>) => (
    <Card className="bg-card border-border hidden overflow-hidden rounded-md md:block">
        <CardContent className="p-0">
            <ScheduleCalendarTimeline
                canCreate={Boolean(renderEmptySlotAction)}
                columnsClassName="grid grid-cols-[76px_repeat(7,minmax(128px,1fr))]"
                ariaLabel="Tygodniowa oś czasu kalendarza"
                shortcutDate={selectedDate}
                filterA11ySummary={filterA11ySummary}
            >
                {days.map((day) => (
                    <ScheduleCalendarDayColumn
                        key={formatScheduleCalendarDateParam(day)}
                        day={day}
                        events={getScheduleCalendarEventsForDate(
                            groupedEvents,
                            day,
                        )}
                        occupancyEvents={getScheduleCalendarEventsForDate(
                            occupancyGroupedEvents,
                            day,
                        )}
                        selectedDate={selectedDate}
                        renderEventActions={renderEventActions}
                        renderEmptySlotAction={renderEmptySlotAction}
                        getEventDetails={getEventDetails}
                        isEventEditable={isEventEditable}
                        onEventDraftChange={onEventDraftChange}
                    />
                ))}
            </ScheduleCalendarTimeline>
        </CardContent>
    </Card>
);
