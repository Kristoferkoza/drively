import { notFound } from 'next/navigation';

import { CalendarOff } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import {
    formatScheduleCalendarDateParam,
    getScheduleCalendarWeekDays,
    parseScheduleCalendarDate,
} from '@/components/schedule-calendar';
import { Card, CardContent } from '@/components/ui/card';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { StudentCourseCalendar } from '../../calendar/StudentCourseCalendar';
import { CourseLessonBookingCard } from '../../components/CourseLessonBookingCard';
import { getMyCourse, getMyCourseCalendarRange } from '../../lib/api';

export const metadata = privatePageMetadata(
    'Jazdy kursu',
    'Rezerwuj jazdy, sprawdzaj grafik i kontroluj postęp praktyki w wybranym kursie.',
);
const getSearchParam = (
    value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value.at(0) : value);

interface MyCourseBookingSearchParams {
    dzien?: string | string[];
    ukryteTypyKalendarza?: string | string[];
}

const MyCourseBookingPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams?: Promise<MyCourseBookingSearchParams>;
}) => {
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

    // A missing course-level instructor no longer suppresses the calendar: the
    // learner's own lessons render regardless. Only a genuine fetch failure
    // returns no calendar, and the booking card is its fallback.
    if (!calendar) {
        return <CourseLessonBookingCard course={course} />;
    }

    return (
        <StudentCourseCalendar
            courseUuid={uuid}
            calendar={calendar}
            selectedDay={selectedDay}
            weekDays={weekDays}
            selectedDate={selectedDate}
        />
    );
};

export default MyCourseBookingPage;
