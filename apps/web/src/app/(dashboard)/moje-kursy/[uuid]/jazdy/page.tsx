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
import { CourseLessonCardsToSignCard } from '../../components/CourseLessonCardsToSignCard';
import { signMyCourseLessonCardAction } from '../../lib/actions/lessons';
import { getMyCourse, getMyCourseCalendarRange } from '../../lib/api/courses';
import { getMyCourseLessonCards } from '../../lib/api/lessons';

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

    const [course, calendar, lessonCards] = await Promise.all([
        getMyCourse(uuid),
        getMyCourseCalendarRange(uuid, {
            dateFrom: formatScheduleCalendarDateParam(weekStart),
            dateTo: formatScheduleCalendarDateParam(weekEnd),
        }),
        getMyCourseLessonCards(uuid),
    ]);
    if (!course) notFound();

    // The lesson a card belongs to is on this tab, so the signature is asked for
    // here too, not only on the course overview.
    const cardsToSign = (
        <CourseLessonCardsToSignCard
            courseUuid={course.uuid}
            cards={lessonCards}
            signAction={signMyCourseLessonCardAction}
        />
    );

    if (course.status !== 'ACTIVE') {
        return (
            <div className="space-y-4">
                {cardsToSign}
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
            </div>
        );
    }

    // A missing course-level instructor no longer suppresses the calendar: the
    // learner's own lessons render regardless. Only a genuine fetch failure
    // returns no calendar, and the booking card is its fallback.
    return (
        <div className="space-y-4">
            {cardsToSign}
            {calendar ? (
                <StudentCourseCalendar
                    courseUuid={uuid}
                    calendar={calendar}
                    selectedDay={selectedDay}
                    weekDays={weekDays}
                    selectedDate={selectedDate}
                />
            ) : (
                <CourseLessonBookingCard course={course} />
            )}
        </div>
    );
};

export default MyCourseBookingPage;
