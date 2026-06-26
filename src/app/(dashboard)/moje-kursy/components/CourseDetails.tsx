import { CourseReadinessCard } from '@/components/course-readiness/CourseReadinessCard';

import type { CourseReadiness } from '@/lib/course-readiness/schemas';
import type { FormState } from '@/types/formState';

import type { MyCourse, MyCourseLessonSlots } from '../lib/schemas';
import { CourseExamsCard } from './CourseExamsCard';
import { CourseHero } from './CourseHero';
import { CourseInstructorCard } from './CourseInstructorCard';
import { CourseInstructorProposalsCard } from './CourseInstructorProposalsCard';
import { CourseLessonBookingCard } from './CourseLessonBookingCard';
import { CourseNextLessonCard } from './CourseNextLessonCard';
import { CoursePaymentCard } from './CoursePaymentCard';
import { CourseReviewCard } from './CourseReviewCard';
import { CourseSchoolContactCard } from './CourseSchoolContactCard';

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
        <div className="space-y-4">
            <CourseHero course={course} paymentStatus={paymentStatus} />

            <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
                <div className="space-y-4">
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
                </div>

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
        </div>
    );
};
