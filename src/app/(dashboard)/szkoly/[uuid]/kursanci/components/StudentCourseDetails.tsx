import { CourseReadinessCard } from '@/components/course-readiness/CourseReadinessCard';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { CourseReadiness } from '@/lib/course-readiness/schemas';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';
import type { FormState } from '@/types/formState';

import type {
    SchoolStudentDetail,
    StudentInstructorOption,
} from '../lib/schemas';
import { PaymentStatusBadge } from './PaymentStatusBadge';
import { StudentContactCard } from './StudentContactCard';
import { StudentCourseDocumentsCard } from './StudentCourseDocumentsCard';
import { StudentCourseExamsCard } from './StudentCourseExamsCard';
import { StudentCourseOverviewTiles } from './StudentCourseOverviewTiles';
import { StudentCoursePaymentsCard } from './StudentCoursePaymentsCard';
import { StudentCourseProgressCard } from './StudentCourseProgressCard';
import { StudentCourseRecentLessonsCard } from './StudentCourseRecentLessonsCard';
import { StudentInstructorCard } from './StudentInstructorCard';
import { StudentLessonSummaryCard } from './StudentLessonSummaryCard';
import { StudentNotesCard } from './StudentNotesCard';
import { StudentRisksCard } from './StudentRisksCard';
import { StudentStatusBadge } from './StudentStatusBadge';
import { StudentTimelineCard } from './StudentTimelineCard';

interface StudentCourseDetailsProps {
    schoolUuid: string;
    courseUuid: string;
    student: SchoolStudentDetail;
    readiness: CourseReadiness;
    canManageReadiness: boolean;
    canManageInstructor?: boolean;
    canManageLessons?: boolean;
    instructorOptions?: StudentInstructorOption[];
    lessonSchedulingOptions?: LessonSchedulingOptions | null;
    updateReadinessAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
    uploadDocumentAction?: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
}

export const StudentCourseDetails = ({
    schoolUuid,
    courseUuid,
    student,
    readiness,
    canManageReadiness,
    canManageInstructor = false,
    canManageLessons = false,
    instructorOptions = [],
    lessonSchedulingOptions = null,
    updateReadinessAction,
    uploadDocumentAction,
}: StudentCourseDetailsProps) => (
    <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card>
            <CardHeader className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                    <CardTitle>{student.fullName}</CardTitle>
                    <Badge variant="primary" showIcon={false}>
                        Kat. {student.category}
                    </Badge>
                    <StudentStatusBadge status={student.status} />
                    <PaymentStatusBadge status={student.payment.status} />
                </div>
                <p className="text-muted-foreground text-sm">
                    {student.courseLabel ||
                        `Kurs kategorii ${student.category}`}
                </p>
            </CardHeader>

            <CardContent className="space-y-5">
                <StudentCourseOverviewTiles student={student} />
                <StudentCourseProgressCard progress={student.progress} />

                <CourseReadinessCard
                    readiness={readiness}
                    editable={canManageReadiness}
                    formAction={
                        canManageReadiness ? updateReadinessAction : undefined
                    }
                    uploadDocumentAction={uploadDocumentAction}
                />

                <StudentCourseExamsCard exams={student.exams} />
                <StudentCourseDocumentsCard documents={student.documents} />
                <StudentCoursePaymentsCard payments={student.payments} />
                <StudentCourseRecentLessonsCard
                    schoolUuid={schoolUuid}
                    student={student}
                    schedulingOptions={lessonSchedulingOptions}
                    canManageLessons={canManageLessons}
                />
                <StudentTimelineCard timeline={student.timeline} />
            </CardContent>
        </Card>

        <div className="space-y-4">
            <StudentContactCard student={student} />
            <StudentRisksCard risks={student.risks} />
            <StudentInstructorCard
                schoolUuid={schoolUuid}
                courseUuid={courseUuid}
                instructor={student.instructor}
                assignmentHistory={student.instructorAssignmentHistory}
                assignmentProposals={student.instructorAssignmentProposals}
                instructorOptions={instructorOptions}
                canManageInstructor={canManageInstructor}
            />
            <StudentNotesCard schoolNotes={student.schoolNotes} />
            <StudentLessonSummaryCard lessons={student.lessons} />
        </div>
    </div>
);
