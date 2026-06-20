import { CourseReadinessCard } from '@/components/course-readiness/CourseReadinessCard';
import { Card, CardContent } from '@/components/ui/card';

import type { CourseReadiness } from '@/lib/course-readiness/schemas';
import type { FormState } from '@/types/formState';

import type { MyCourse, MyCourseLessonSlots } from '../lib/schemas';
import { CourseDetailsHeader } from './CourseDetailsHeader';
import { CourseExamsCard } from './CourseExamsCard';
import { CourseInstructorCard } from './CourseInstructorCard';
import { CourseInstructorProposalsCard } from './CourseInstructorProposalsCard';
import { CourseLessonBookingCard } from './CourseLessonBookingCard';
import { CourseNextLessonCard } from './CourseNextLessonCard';
import { CoursePaymentCard } from './CoursePaymentCard';
import { CourseProgressCard } from './CourseProgressCard';
import { CourseReviewCard } from './CourseReviewCard';
import { CourseSchoolContactCard } from './CourseSchoolContactCard';
import { CourseSummaryTiles } from './CourseSummaryTiles';

interface CourseDetailsProps {
    course: MyCourse;
    readiness: CourseReadiness;
    createStateExamAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
    uploadDocumentAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
    createReviewAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
    respondToInstructorProposalAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
    respondToLessonProposalAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
    availableLessonSlots: MyCourseLessonSlots | null;
    selectedLessonDurationMinutes: number;
    reserveLessonAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
}

export const CourseDetails = ({
    course,
    readiness,
    createStateExamAction,
    uploadDocumentAction,
    createReviewAction,
    respondToInstructorProposalAction,
    respondToLessonProposalAction,
    availableLessonSlots,
    selectedLessonDurationMinutes,
    reserveLessonAction,
}: CourseDetailsProps) => {
    const paymentStatus = course.payment?.status ?? 'MISSING';

    return (
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <Card>
                <CourseDetailsHeader
                    course={course}
                    paymentStatus={paymentStatus}
                />

                <CardContent className="space-y-5">
                    <CourseSummaryTiles course={course} />
                    <CourseProgressCard progress={course.progress} />

                    <CourseReadinessCard
                        readiness={readiness}
                        uploadDocumentAction={uploadDocumentAction}
                    />

                    <CourseExamsCard
                        exams={course.exams}
                        createStateExamAction={createStateExamAction}
                    />

                    <CourseReviewCard
                        course={course}
                        createReviewAction={createReviewAction}
                    />

                    <CourseNextLessonCard
                        courseUuid={course.uuid}
                        lesson={course.nextLesson}
                        respondToLessonProposalAction={
                            respondToLessonProposalAction
                        }
                    />

                    <CourseLessonBookingCard
                        course={course}
                        slots={availableLessonSlots}
                        selectedDurationMinutes={selectedLessonDurationMinutes}
                        reserveAction={reserveLessonAction}
                    />
                </CardContent>
            </Card>

            <div className="space-y-4">
                <CourseInstructorProposalsCard
                    courseUuid={course.uuid}
                    proposals={course.instructorAssignmentProposals}
                    respondAction={respondToInstructorProposalAction}
                />
                <CourseInstructorCard instructor={course.instructor} />
                <CoursePaymentCard
                    payment={course.payment}
                    paymentStatus={paymentStatus}
                />
                <CourseSchoolContactCard school={course.school} />
            </div>
        </div>
    );
};
