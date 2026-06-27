import { CalendarClock, Info } from 'lucide-react';

import { IconText } from '@/components/IconText';
import {
    SCHEDULE_CALENDAR_HIDDEN_LEGEND_TYPES_PARAM_NAME,
    ScheduleCalendar,
} from '@/components/schedule-calendar';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { StudentSlotReserveAction } from './StudentSlotReserveAction';
import {
    getStudentScheduleCalendarEventDetails,
    getStudentScheduleCalendarLegend,
    toStudentScheduleCalendarEvents,
    type StudentScheduleCalendarEvent,
} from './student-calendar-adapter';
import type { StudentCalendarRange } from './student-calendar-schemas';

const MINUTES_PER_PRACTICE_UNIT = 60;

const formatPracticeUnits = (units: number) =>
    `${new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2 }).format(units)} h`;

interface StudentCourseCalendarProps {
    courseUuid: string;
    calendar: StudentCalendarRange;
    selectedDay: Date;
    weekDays: readonly Date[];
    selectedDate: string;
    hiddenLegendTypes: readonly string[];
}

/**
 * Learner-facing course calendar built on the shared schedule calendar.
 *
 * It shows the learner's own lessons and every materialized bookable slot from
 * the assigned instructor. Reservation is wired through the slot drawer action,
 * so a click always reserves a concrete prepared slot rather than a free-form
 * time range.
 */
export const StudentCourseCalendar = ({
    courseUuid,
    calendar,
    selectedDay,
    weekDays,
    selectedDate,
    hiddenLegendTypes,
}: StudentCourseCalendarProps) => {
    const events = toStudentScheduleCalendarEvents(calendar.events);
    const legend = getStudentScheduleCalendarLegend(calendar.legend);
    const bookableSlotCount = events.filter(
        (event) => event.type === 'bookable_slot',
    ).length;
    const smallestSlotUnits = 60 / MINUTES_PER_PRACTICE_UNIT;
    const hasPracticeCapacity =
        calendar.bookablePracticeUnits >= smallestSlotUnits;

    const renderEventActions = (event: StudentScheduleCalendarEvent) => {
        if (event.type !== 'bookable_slot' || !event.bookableSlotUuid) {
            return null;
        }

        return (
            <StudentSlotReserveAction
                courseUuid={courseUuid}
                bookableSlotUuid={event.bookableSlotUuid}
                canReserve={event.canReserve ?? false}
            />
        );
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                        <IconText icon={CalendarClock} iconTone="primary">
                            <CardTitle>Twój kalendarz jazd</CardTitle>
                        </IconText>
                        <CardDescription>
                            Wybierz wolny termin przygotowany przez instruktora{' '}
                            {calendar.instructorName}. Rezerwujesz konkretny
                            slot, bez ręcznego wpisywania godziny.
                        </CardDescription>
                    </div>
                    <Badge variant="secondary" showIcon={false}>
                        Pozostało{' '}
                        {formatPracticeUnits(calendar.bookablePracticeUnits)}{' '}
                        jazd
                    </Badge>
                </div>
            </CardHeader>

            <CardContent className="space-y-4">
                {!hasPracticeCapacity ? (
                    <div className="bg-muted/50 text-muted-foreground flex gap-3 rounded-md p-4 text-sm">
                        <Info
                            className="text-primary mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <p>
                            Wykorzystano limit godzin praktyki w tym kursie.
                            Skontaktuj się ze szkołą, aby zaplanować kolejne
                            jazdy.
                        </p>
                    </div>
                ) : null}

                <ScheduleCalendar<StudentScheduleCalendarEvent>
                    selectedDay={selectedDay}
                    weekDays={weekDays}
                    selectedDate={selectedDate}
                    events={events}
                    legend={legend}
                    hiddenLegendTypes={hiddenLegendTypes}
                    legendFilterParamName={
                        SCHEDULE_CALENDAR_HIDDEN_LEGEND_TYPES_PARAM_NAME
                    }
                    emptyTitle={
                        bookableSlotCount === 0
                            ? 'Brak wolnych terminów tego dnia'
                            : 'Brak wpisów tego dnia'
                    }
                    emptyDescription="Zmień dzień albo poproś szkołę o wystawienie dodatkowych terminów jazd."
                    renderEventActions={renderEventActions}
                    getEventDetails={getStudentScheduleCalendarEventDetails}
                />
            </CardContent>
        </Card>
    );
};
