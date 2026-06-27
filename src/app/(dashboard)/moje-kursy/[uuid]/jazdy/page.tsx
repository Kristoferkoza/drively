import { notFound } from 'next/navigation';

import { CalendarOff } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import {
    formatScheduleCalendarDateParam,
    getScheduleCalendarHiddenLegendTypes,
    getScheduleCalendarWeekDays,
    parseScheduleCalendarDate,
} from '@/components/schedule-calendar';
import { Card, CardContent } from '@/components/ui/card';

import { StudentCourseCalendar } from '../../_calendar/StudentCourseCalendar';
import { CourseLessonBookingCard } from '../../components/CourseLessonBookingCard';
import { reserveMyCourseLessonAction } from '../../lib/actions';
import { getMyCourse, getMyCourseCalendarRange } from '../../lib/api';

const DEFAULT_LESSON_DURATION = 90;

const getSearchParam = (
    value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value.at(0) : value);

interface MyCourseBookingSearchParams {
    dzien?: string | string[];
    ukryteTypyKalendarza?: string | string[];
}

export default async function MyCourseBookingPage({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams?: Promise<MyCourseBookingSearchParams>;
}) {
    const { uuid } = await params;
    const resolvedSearchParams = searchParams ? await searchParams : {};

    const selectedDay = parseScheduleCalendarDate(
        getSearchParam(resolvedSearchParams.dzien),
    );
    const selectedDate = formatScheduleCalendarDateParam(selectedDay);
    const weekDays = getScheduleCalendarWeekDays(selectedDay);
    const [weekStart] = weekDays;
    const weekEnd = weekDays.at(-1);

    if (!weekStart || !weekEnd) notFound();

    const [course, calendar] = await Promise.all([
        getMyCourse(uuid),
        getMyCourseCalendarRange(uuid, {
            dateFrom: formatScheduleCalendarDateParam(weekStart),
            dateTo: formatScheduleCalendarDateParam(weekEnd),
        }),
    ]);
    if (!course) notFound();

    if (course.status !== 'ACTIVE') {
        return (
            <Card>
                <CardContent className="p-6">
                    <EmptyState
                        icon={CalendarOff}
                        title="Rezerwacja niedostępna"
                        description="Umawianie jazd jest możliwe tylko dla aktywnego kursu."
                        variant="inline"
                    />
                </CardContent>
            </Card>
        );
    }

    // No assigned instructor (or a transient error) returns no calendar. The
    // booking card is the fallback that explains the instructor and availability
    // situation to the learner without a calendar shell.
    if (!calendar) {
        return (
            <CourseLessonBookingCard
                course={course}
                slots={null}
                selectedDurationMinutes={DEFAULT_LESSON_DURATION}
                reserveAction={reserveMyCourseLessonAction}
            />
        );
    }

    const hiddenLegendTypes = getScheduleCalendarHiddenLegendTypes(
        resolvedSearchParams.ukryteTypyKalendarza,
        calendar.legend,
    );

    return (
        <StudentCourseCalendar
            courseUuid={uuid}
            calendar={calendar}
            selectedDay={selectedDay}
            weekDays={weekDays}
            selectedDate={selectedDate}
            hiddenLegendTypes={hiddenLegendTypes}
        />
    );
}
