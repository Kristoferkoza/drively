import { notFound } from 'next/navigation';

import { CalendarOff } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { getScheduleCalendarWeek } from '@/components/schedule-calendar';
import { Card, CardContent } from '@/components/ui/card';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { firstSearchParam } from '@/utils/first-search-param';

import { StudentCourseCalendar } from '../../calendar/StudentCourseCalendar';
import { CourseInstructorProposalsCard } from '../../components/CourseInstructorProposalsCard';
import { CourseLessonBookingCard } from '../../components/CourseLessonBookingCard';
import { CourseLessonCardsToSignCard } from '../../components/CourseLessonCardsToSignCard';
import {
    respondToMyCourseInstructorProposalAction,
    signMyCourseLessonCardAction,
} from '../../lib/actions/lessons';
import {
    getMyCourse,
    getMyCourseBookableDays,
    getMyCourseCalendarRange,
    getMyCourseNextFreeSlot,
} from '../../lib/api/courses';
import { getMyCourseLessonCards } from '../../lib/api/lessons';

export const metadata = privatePageMetadata(
    'Jazdy kursu',
    'Rezerwuj jazdy, sprawdzaj grafik i kontroluj postęp praktyki w wybranym kursie.',
);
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

    const { selectedDay, selectedDate, weekDays, range } =
        getScheduleCalendarWeek(firstSearchParam(resolvedSearchParams.dzien));

    const [course, calendar, bookableDays, lessonCards] = await Promise.all([
        getMyCourse(uuid),
        getMyCourseCalendarRange(uuid, range),
        getMyCourseBookableDays(uuid, selectedDay),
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

    // An open proposal is why the current instructor's days stay empty, so the
    // decision sits above the calendar instead of only on the overview.
    const activeProposals = course.instructorAssignmentProposals.filter(
        (proposal) => proposal.isActive,
    );

    // A week without a free slot says when the next one is; without an
    // instructor no slot can appear, so there is nothing to look for.
    const nextFreeSlot =
        calendar?.instructorUuid &&
        !calendar.events.some((event) => event.type === 'bookable_slot')
            ? await getMyCourseNextFreeSlot(
                  uuid,
                  weekDays.at(-1) ?? selectedDay,
              )
            : null;

    // A missing course-level instructor no longer suppresses the calendar: the
    // learner's own lessons render regardless. Only a genuine fetch failure
    // returns no calendar, and the booking card is its fallback.
    return (
        <div className="space-y-4">
            {cardsToSign}
            <CourseInstructorProposalsCard
                courseUuid={course.uuid}
                proposals={activeProposals}
                respondAction={respondToMyCourseInstructorProposalAction}
                note="Kalendarz poniżej pokazuje wolne terminy obecnego instruktora, więc może być pusty. Po akceptacji zmiany pojawią się w nim terminy proponowanego instruktora."
            />
            {calendar ? (
                <StudentCourseCalendar
                    courseUuid={uuid}
                    calendar={calendar}
                    bookableDays={bookableDays}
                    nextFreeSlot={nextFreeSlot}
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
