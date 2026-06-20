import { notFound } from 'next/navigation';

import { ClipboardList } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { myCourseRoutes } from '@/lib/routes';

import { CourseDetails } from '../components/CourseDetails';
import {
    createMyCourseReviewAction,
    createMyCourseStateExamAction,
    reserveMyCourseLessonAction,
    respondToMyCourseInstructorProposalAction,
    respondToMyCourseLessonProposalAction,
    uploadMyCourseDocumentAction,
} from '../lib/actions';
import {
    getMyCourse,
    getMyCourseAvailableLessonSlots,
    getMyCourseReadiness,
} from '../lib/api';

const LESSON_DURATION_OPTIONS = [60, 90, 120] as const;
const DEFAULT_LESSON_DURATION = 90;

const getLessonDurationMinutes = (value: string | undefined): number => {
    const parsed = Number(value);
    return LESSON_DURATION_OPTIONS.some((option) => option === parsed)
        ? parsed
        : DEFAULT_LESSON_DURATION;
};

export default async function MyCourseDetailsPage({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams?: Promise<{ czas?: string }>;
}) {
    const { uuid } = await params;
    const resolvedSearchParams = searchParams ? await searchParams : {};
    const lessonDurationMinutes = getLessonDurationMinutes(
        resolvedSearchParams.czas,
    );
    const [course, readiness, availableLessonSlots] = await Promise.all([
        getMyCourse(uuid),
        getMyCourseReadiness(uuid),
        getMyCourseAvailableLessonSlots(uuid, {
            durationMinutes: lessonDurationMinutes,
        }),
    ]);
    if (!course || !readiness) notFound();

    const title = course.courseLabel
        ? `Kurs kat. ${course.category} — ${course.courseLabel}`
        : `Kurs kat. ${course.category}`;

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={ClipboardList}
                title={title}
                description="Szczegóły kursu, postęp i kontakt ze szkołą"
                backLinkHref={myCourseRoutes.list.format()}
                backLinkText="Wróć do kursów"
            />

            <CourseDetails
                course={course}
                readiness={readiness}
                createStateExamAction={createMyCourseStateExamAction.bind(
                    null,
                    uuid,
                )}
                uploadDocumentAction={uploadMyCourseDocumentAction.bind(
                    null,
                    uuid,
                )}
                createReviewAction={createMyCourseReviewAction.bind(null, uuid)}
                respondToInstructorProposalAction={
                    respondToMyCourseInstructorProposalAction
                }
                respondToLessonProposalAction={
                    respondToMyCourseLessonProposalAction
                }
                availableLessonSlots={availableLessonSlots}
                selectedLessonDurationMinutes={lessonDurationMinutes}
                reserveLessonAction={reserveMyCourseLessonAction}
            />
        </div>
    );
}
