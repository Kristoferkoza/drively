import { notFound } from 'next/navigation';

import {
    ScheduleCalendar,
    ScheduleCalendarLegend,
    formatScheduleCalendarDateParam,
    getScheduleCalendarWeekDays,
    parseScheduleCalendarDate,
} from '@/components/schedule-calendar';
import { Badge } from '@/components/ui/badge';

import { BookableSlotsManager } from '../../_calendar/components/BookableSlotsManager';
import { createBookableSlotCalendarRenderers } from '../../_calendar/components/BookableSlotCalendarActions';
import { InstructorCalendarToolbar } from '../../_calendar/components/InstructorCalendarToolbar';
import type { SchoolCalendarEvent } from '../../lib/calendar-schemas';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolCalendarRange } from '../../lib/api';

interface LessonCalendarSearchParams {
    dzien?: string | string[];
    instruktor?: string | string[];
}

interface LessonCalendarPageProps {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<LessonCalendarSearchParams>;
}

const getSearchParam = (
    value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value.at(0) : value);

const lessonCalendarEventTypes = new Set<SchoolCalendarEvent['type']>([
    'lesson',
    'bookable_slot',
    'instructor_availability',
    'instructor_unavailable',
]);

const getDefaultInstructorUuid = (
    calendarInstructors: readonly { uuid: string; isCurrentUser: boolean }[],
    selectedInstructorUuid?: string,
): string | undefined =>
    selectedInstructorUuid ??
    calendarInstructors.find((instructor) => instructor.isCurrentUser)?.uuid ??
    calendarInstructors[0]?.uuid;

const getInstructorCalendarEvents = (
    events: readonly SchoolCalendarEvent[],
    instructorUuid?: string,
): SchoolCalendarEvent[] =>
    events.filter(
        (event) =>
            lessonCalendarEventTypes.has(event.type) &&
            (!instructorUuid || event.instructorUuid === instructorUuid),
    );

export default async function LessonCalendarPage({
    params,
    searchParams,
}: LessonCalendarPageProps) {
    const { uuid } = await params;
    const resolvedSearchParams = await searchParams;
    const access = await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['lessonView'],
    });

    const requestedInstructorUuid = getSearchParam(
        resolvedSearchParams.instruktor,
    );
    const selectedDay = parseScheduleCalendarDate(
        getSearchParam(resolvedSearchParams.dzien),
    );
    const selectedDate = formatScheduleCalendarDateParam(selectedDay);
    const weekDays = getScheduleCalendarWeekDays(selectedDay);
    const [weekStart] = weekDays;
    const weekEnd = weekDays.at(-1);

    if (!weekStart || !weekEnd) notFound();

    const calendar = await getSchoolCalendarRange(uuid, {
        dateFrom: formatScheduleCalendarDateParam(weekStart),
        dateTo: formatScheduleCalendarDateParam(weekEnd),
        instructorUuid: requestedInstructorUuid,
    });

    if (!calendar) notFound();

    const selectedInstructorUuid = getDefaultInstructorUuid(
        calendar.instructors,
        requestedInstructorUuid,
    );
    const events = getInstructorCalendarEvents(
        calendar.events,
        selectedInstructorUuid,
    );
    const legend = calendar.legend.filter((item) =>
        ['lesson', 'bookable_slot', 'availability', 'unavailable'].includes(
            item.type,
        ),
    );
    const canManageBookableSlots =
        access.permissions.canManageAvailability ||
        access.permissions.canTeachLessons;
    const { renderEventActions, renderEmptySlotAction } =
        createBookableSlotCalendarRenderers({
            schoolUuid: uuid,
            canManageBookableSlots,
            selectedInstructorUuid,
            instructors: calendar.instructors,
        });

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold">
                            Kalendarz instruktora
                        </h2>
                        <Badge variant="pending" showIcon={false}>
                            {calendar.timezone}
                        </Badge>
                    </div>
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        Ten widok pokazuje lekcje, propozycje, dostępność,
                        niedostępności oraz sloty rezerwacyjne wybranego
                        instruktora. Zakres dat zmienisz bezpośrednio w
                        nagłówku kalendarza.
                    </p>
                </div>
                <p className="text-muted-foreground text-sm md:text-right">
                    {events.length} wpisów w wybranym tygodniu
                </p>
            </div>

            <InstructorCalendarToolbar
                selectedInstructorUuid={selectedInstructorUuid}
                instructors={calendar.instructors}
            />

            {canManageBookableSlots ? (
                <BookableSlotsManager
                    schoolUuid={uuid}
                    selectedDate={selectedDate}
                    selectedInstructorUuid={selectedInstructorUuid}
                    instructors={calendar.instructors}
                />
            ) : null}

            <ScheduleCalendarLegend legend={legend} />

            <ScheduleCalendar
                selectedDay={selectedDay}
                weekDays={weekDays}
                selectedDate={selectedDate}
                events={events}
                emptyTitle="Brak wpisów tego dnia"
                emptyDescription="Wybrany instruktor nie ma jeszcze lekcji, slotów ani wyjątków dostępności w tym dniu."
                renderEventActions={renderEventActions}
                renderEmptySlotAction={renderEmptySlotAction}
            />
        </div>
    );
}
