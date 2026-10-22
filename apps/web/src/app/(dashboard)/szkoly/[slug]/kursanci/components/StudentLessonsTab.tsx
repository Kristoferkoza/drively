import { getSchoolEnrollmentDocumentationCard } from '../../lib/api/lesson-documentation';
import { getSchoolLessonSchedulingOptions } from '../../lib/api/school';
import { getSchoolStudentInstallments } from '../lib/api/installments';
import { getSchoolStudentCourseClosure } from '../lib/api/students';
import type { StudentDetailTabProps } from './StudentCourseDetails';
import { StudentCourseRecentLessonsCard } from './StudentCourseRecentLessonsCard';
import { StudentDocumentationCard } from './StudentDocumentationCard';
import { StudentLessonSummaryCard } from './StudentLessonSummaryCard';
import { StudentPracticeBalanceCard } from './StudentPracticeBalanceCard';
import { StudentPracticeHoursDialog } from './StudentPracticeHoursDialog';

export const StudentLessonsTab = async ({
    schoolSlug,
    courseUuid,
    student,
    access,
    openSchedulingOnMount,
}: StudentDetailTabProps) => {
    const [courseClosure, documentationCard, installments, schedulingOptions] =
        await Promise.all([
            getSchoolStudentCourseClosure(schoolSlug, courseUuid),
            getSchoolEnrollmentDocumentationCard(schoolSlug, courseUuid),
            getSchoolStudentInstallments(schoolSlug, courseUuid),
            access.canManageLessons
                ? getSchoolLessonSchedulingOptions(schoolSlug, student.category)
                : null,
        ]);

    return (
        <div className="grid gap-4 xl:grid-cols-[0.8fr_1.2fr]">
            <div className="space-y-4">
                <StudentLessonSummaryCard lessons={student.lessons} />
                <StudentPracticeBalanceCard
                    balance={student.practiceBalance}
                    action={
                        access.canManageStudents && !courseClosure?.closedAt ? (
                            <StudentPracticeHoursDialog
                                schoolSlug={schoolSlug}
                                courseUuid={courseUuid}
                            />
                        ) : undefined
                    }
                />
                <StudentDocumentationCard
                    schoolSlug={schoolSlug}
                    courseUuid={courseUuid}
                    card={documentationCard}
                />
            </div>
            <StudentCourseRecentLessonsCard
                schoolSlug={schoolSlug}
                student={student}
                schedulingOptions={schedulingOptions}
                overdueInstallmentAmount={installments?.overdueAmount ?? 0}
                openSchedulingOnMount={openSchedulingOnMount}
                canManageLessons={access.canManageLessons}
                canInviteStudents={access.canManageStudents}
            />
        </div>
    );
};
