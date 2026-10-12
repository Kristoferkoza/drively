import Link from 'next/link';
import { notFound } from 'next/navigation';

import { CalendarPlus } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { myCourseRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { DriverZoneNowSection } from '../../strefa-kierowcy/components/panel/DriverZoneNowSection';
import { getDriverZoneMoves } from '../../strefa-kierowcy/lib/panel/next-moves';
import { CourseInstructorCard } from '../components/CourseInstructorCard';
import { CourseInstructorProposalsCard } from '../components/CourseInstructorProposalsCard';
import { CourseLessonCardsToSignCard } from '../components/CourseLessonCardsToSignCard';
import { CourseNextLessonCard } from '../components/CourseNextLessonCard';
import { CoursePaymentCard } from '../components/CoursePaymentCard';
import { CourseReviewCard } from '../components/CourseReviewCard';
import { CourseSchoolContactCard } from '../components/CourseSchoolContactCard';
import {
    respondToMyCourseInstructorProposalAction,
    respondToMyCourseLessonProposalAction,
    signMyCourseLessonCardAction,
} from '../lib/actions/lessons';
import { createMyCourseReviewAction } from '../lib/actions/review';
import { getMyCourse, getMyCourseReadiness } from '../lib/api/courses';
import { getMyCourseLessonCards } from '../lib/api/lessons';

export const metadata = privatePageMetadata(
    'Szczegóły kursu',
    'Zobacz najważniejsze informacje, postęp, płatności i kolejne kroki w swoim kursie.',
);
const NoNextLessonCard = ({ courseUuid }: { courseUuid: string }) => (
    <Card>
        <CardContent className="flex flex-col items-start gap-3 p-6">
            <IconText
                icon={CalendarPlus}
                iconTone="primary"
                className="font-bold"
            >
                Brak zaplanowanej jazdy
            </IconText>
            <p className="text-muted-foreground text-sm">
                Nie masz teraz umówionej jazdy. Wybierz wolny termin
                przygotowany przez instruktora.
            </p>
            <Button asChild>
                <Link
                    href={myCourseRoutes.detailsBooking.format({ courseUuid })}
                >
                    Umów jazdę
                </Link>
            </Button>
        </CardContent>
    </Card>
);

const MyCourseOverviewPage = async ({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;
    const [course, lessonCards, readiness] = await Promise.all([
        getMyCourse(uuid),
        getMyCourseLessonCards(uuid),
        getMyCourseReadiness(uuid),
    ]);
    if (!course) notFound();

    // The queue the home screen shortens to one line; the driver zone that also
    // shows it is switched off in the pilot, so this is where it stays reachable.
    const moves = getDriverZoneMoves({
        readiness,
        course,
        lessonCards,
        now: new Date(),
    });

    return (
        <div className="space-y-4">
            <DriverZoneNowSection moves={moves} />

            {course.nextLesson ? (
                <CourseNextLessonCard
                    courseUuid={course.uuid}
                    lesson={course.nextLesson}
                    awaitingSchoolConfirmation={
                        course.nextLessonAwaitingSchoolConfirmation
                    }
                    respondToLessonProposalAction={
                        respondToMyCourseLessonProposalAction
                    }
                />
            ) : (
                course.status === 'ACTIVE' && (
                    <NoNextLessonCard courseUuid={course.uuid} />
                )
            )}

            <CourseLessonCardsToSignCard
                courseUuid={course.uuid}
                cards={lessonCards}
                signAction={signMyCourseLessonCardAction}
            />

            <CourseInstructorProposalsCard
                courseUuid={course.uuid}
                proposals={course.instructorAssignmentProposals}
                respondAction={respondToMyCourseInstructorProposalAction}
            />

            <CourseReviewCard
                course={course}
                createReviewAction={createMyCourseReviewAction.bind(
                    null,
                    course.uuid,
                )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
                <CourseInstructorCard instructor={course.instructor} />
                <CoursePaymentCard
                    courseUuid={course.uuid}
                    payment={course.payment}
                    installments={course.installments}
                />
                <CourseSchoolContactCard course={course} />
            </div>
        </div>
    );
};

export default MyCourseOverviewPage;
