'use client';

import { useActionState, useState } from 'react';
import { useRouter } from 'next/navigation';

import { CalendarClock, Info } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { ScheduleCalendar } from '@/components/schedule-calendar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { toLessonCalendarLegend } from '@/lib/calendar/event-adapter';
import { formatDate } from '@/lib/formatters/date';
import { formatPersonWithRole } from '@/lib/formatters/name';
import { formatPracticeHours } from '@/lib/formatters/number';
import type { FormState } from '@/types/form-state';

import {
    cancelMyCourseLessonAction,
    rescheduleMyCourseLessonAction,
} from '../lib/actions/lessons';
import { StudentLessonActions } from './StudentLessonActions';
import { StudentNextFreeSlotNotice } from './StudentNextFreeSlotNotice';
import { StudentSlotRescheduleAction } from './StudentSlotRescheduleAction';
import { StudentSlotReserveAction } from './StudentSlotReserveAction';
import {
    getStudentScheduleCalendarEventDetails,
    studentCalendarLegendTones,
    toStudentScheduleCalendarEvents,
    type StudentScheduleCalendarEvent,
} from './student-calendar-adapter';
import type {
    NextFreeSlotLookup,
    StudentCalendarRange,
} from './student-calendar-schemas';
import { useBookableDayMarks } from './use-bookable-day-marks';

const MINUTES_PER_PRACTICE_UNIT = 60;

const initialLessonActionState: FormState = { success: false };

interface StudentCourseCalendarProps {
    courseUuid: string;
    calendar: StudentCalendarRange;
    bookableDays: readonly string[] | null;
    nextFreeSlot: NextFreeSlotLookup | null;
    selectedDay: Date;
    weekDays: readonly Date[];
    selectedDate: string;
}

// The learner's own lessons plus every materialized bookable slot from the
// assigned instructor. Reservation goes through the slot drawer action, so a
// click always reserves a concrete prepared slot rather than a free-form range.
export const StudentCourseCalendar = ({
    courseUuid,
    calendar,
    bookableDays,
    nextFreeSlot,
    selectedDay,
    weekDays,
    selectedDate,
}: StudentCourseCalendarProps) => {
    const router = useRouter();
    const events = toStudentScheduleCalendarEvents(calendar.events);
    const dayMarks = useBookableDayMarks(courseUuid, bookableDays);
    // Component state, not the URL: revalidation after a server action restored
    // Next's internal URL from submit time and overwrote the nuqs param. A
    // snapshot, not just the uuid: a reschedule usually crosses into another week.
    const [rescheduleTarget, setRescheduleTarget] = useState<{
        lessonUuid: string;
        durationMinutes: number;
        startsAt: Date;
        startTime: string;
    } | null>(null);
    // The action states live here, not in the drawer: revalidation removes the
    // event and unmounts the drawer, so the toast has to survive in the parent.
    const [rescheduleState, rescheduleFormAction, reschedulePending] =
        useActionState(
            rescheduleMyCourseLessonAction,
            initialLessonActionState,
        );
    const [cancelState, cancelFormAction, cancelPending] = useActionState(
        cancelMyCourseLessonAction,
        initialLessonActionState,
    );

    useFormStateToast(rescheduleState, {
        onSuccess: () => {
            setRescheduleTarget(null);
            router.refresh();
        },
    });
    useFormStateToast(cancelState, {
        onSuccess: () => {
            // A cancelled lesson could be the reschedule target - a mode
            // without a target would show an empty banner and a backend 400.
            setRescheduleTarget(null);
            router.refresh();
        },
    });
    // The hours freed by the rescheduled lesson count toward the new slot -
    // without it a learner who has used the full limit could not reschedule
    // a lesson 1:1 (the backend does the same inside its transaction).
    const rescheduledUnits =
        (rescheduleTarget?.durationMinutes ?? 0) / MINUTES_PER_PRACTICE_UNIT;
    const legend = toLessonCalendarLegend(
        calendar.legend,
        studentCalendarLegendTones,
    );
    const bookableSlotCount = events.filter(
        (event) => event.type === 'bookable_slot',
    ).length;
    const smallestSlotUnits = 60 / MINUTES_PER_PRACTICE_UNIT;
    const hasPracticeCapacity =
        calendar.bookablePracticeUnits >= smallestSlotUnits;
    // No course-level assigned instructor means the backend has nobody's
    // availability to draw new bookable slots from, but the learner's own
    // already-scheduled lessons still render above.
    const hasAssignedInstructor = Boolean(calendar.instructorUuid);

    const renderEventActions = (event: StudentScheduleCalendarEvent) => {
        if (
            event.type === 'lesson' &&
            event.isOwnLesson &&
            event.status === 'scheduled'
        ) {
            return (
                <StudentLessonActions
                    courseUuid={courseUuid}
                    lessonUuid={event.uuid}
                    canReschedule={event.canReschedule ?? false}
                    canCancel={event.canCancel ?? false}
                    // A missing answer is read as the costly branch: warning
                    // about a loss that does not happen is the smaller harm.
                    cancellationCost={
                        event.cancellationCost ?? 'hours_forfeited'
                    }
                    policyHours={calendar.cancellationPolicyHours}
                    onReschedule={() =>
                        setRescheduleTarget({
                            lessonUuid: event.uuid,
                            durationMinutes: event.durationMinutes ?? 0,
                            startsAt: event.startsAt,
                            startTime: event.startTime,
                        })
                    }
                    cancelFormAction={cancelFormAction}
                    cancelPending={cancelPending}
                />
            );
        }

        if (event.type !== 'bookable_slot' || !event.bookableSlotUuid) {
            return null;
        }

        if (rescheduleTarget) {
            const requiredUnits =
                (event.durationMinutes ?? 0) / MINUTES_PER_PRACTICE_UNIT;
            const canReserveForReschedule =
                requiredUnits <=
                calendar.bookablePracticeUnits + rescheduledUnits;

            return (
                <StudentSlotRescheduleAction
                    courseUuid={courseUuid}
                    lessonUuid={rescheduleTarget.lessonUuid}
                    bookableSlotUuid={event.bookableSlotUuid}
                    canReserve={canReserveForReschedule}
                    formAction={rescheduleFormAction}
                    pending={reschedulePending}
                />
            );
        }

        return (
            <StudentSlotReserveAction
                courseUuid={courseUuid}
                policyHours={calendar.cancellationPolicyHours}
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
                            {hasAssignedInstructor
                                ? `Wybierz wolny termin, który przygotował ${formatPersonWithRole('instruktor', calendar.instructorName ?? '')}. Rezerwujesz gotową godzinę, bez wpisywania jej ręcznie.`
                                : 'Szkoła nie przypisała jeszcze instruktora do kursu, więc nie ma tu nowych wolnych terminów. Twoje już zaplanowane jazdy widzisz poniżej.'}
                        </CardDescription>
                    </div>
                    <Badge variant="default" showIcon={false}>
                        Do zarezerwowania:{' '}
                        {formatPracticeHours(calendar.bookablePracticeUnits)}
                    </Badge>
                </div>
            </CardHeader>

            <CardContent className="space-y-4">
                {!hasPracticeCapacity && (
                    <div className="bg-muted/50 text-muted-foreground flex gap-3 rounded-md p-4 text-sm">
                        <Info
                            className="text-primary-text mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <p>
                            Wykorzystano limit godzin praktyki w tym kursie.
                            Skontaktuj się ze szkołą, aby zaplanować kolejne
                            jazdy.
                        </p>
                    </div>
                )}

                {rescheduleTarget && (
                    <div className="border-primary/40 bg-primary/5 flex flex-wrap items-center justify-between gap-3 rounded-md border p-4 text-sm">
                        <IconText icon={CalendarClock} iconTone="primary">
                            <span>
                                Przekładasz jazdę z{' '}
                                {formatDate(rescheduleTarget.startsAt, {
                                    long: true,
                                })}
                                , {rescheduleTarget.startTime}. Wybierz nowy
                                wolny termin w kalendarzu.
                            </span>
                        </IconText>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setRescheduleTarget(null)}
                        >
                            Zrezygnuj z przełożenia
                        </Button>
                    </div>
                )}

                {nextFreeSlot && (
                    <StudentNextFreeSlotNotice lookup={nextFreeSlot} />
                )}

                <ScheduleCalendar<StudentScheduleCalendarEvent>
                    selectedDay={selectedDay}
                    weekDays={weekDays}
                    selectedDate={selectedDate}
                    events={events}
                    legend={legend}
                    dayMarks={dayMarks}
                    emptyTitle={
                        bookableSlotCount === 0
                            ? 'Brak wolnych terminów tego dnia'
                            : 'Brak wpisów tego dnia'
                    }
                    emptyDescription={
                        hasAssignedInstructor
                            ? 'Zmień dzień albo poproś szkołę o wystawienie dodatkowych terminów jazd.'
                            : 'Szkoła nie przypisała jeszcze instruktora do kursu, więc na razie nie ma tu nowych terminów do zarezerwowania.'
                    }
                    renderEventActions={renderEventActions}
                    getEventDetails={getStudentScheduleCalendarEventDetails}
                />
            </CardContent>
        </Card>
    );
};
