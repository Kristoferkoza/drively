import { notFound } from 'next/navigation';

import { CourseReadinessCard } from '@/components/course-readiness/CourseReadinessCard';

import { DocumentActionsDialog } from '../dokumenty/components/DocumentActionsDialog';
import { updateStudentReadiness } from '../lib/actions/course';
import { getSchoolStudentInstallments } from '../lib/api/installments';
import {
    getSchoolStudentCompletionCertificate,
    getSchoolStudentCompletionPackage,
    getSchoolStudentCourseClosure,
    getSchoolStudentReadiness,
    getSchoolStudentTheoryPractice,
} from '../lib/api/students';
import { getClosureWarnings } from '../lib/schemas/completion-package';
import { StudentCompletionCertificateCard } from './StudentCompletionCertificateCard';
import { StudentCompletionPackageCard } from './StudentCompletionPackageCard';
import { StudentCourseClosureCard } from './StudentCourseClosureCard';
import { StudentCourseCompletionSection } from './StudentCourseCompletionSection';
import type { StudentDetailTabProps } from './StudentCourseDetails';
import { StudentCourseExamsCard } from './StudentCourseExamsCard';
import { StudentCoursePaymentsCard } from './StudentCoursePaymentsCard';
import { StudentInstallmentsCard } from './StudentInstallmentsCard';
import { StudentTheoryPracticeCard } from './StudentTheoryPracticeCard';

export const StudentFormalitiesTab = async ({
    schoolSlug,
    courseUuid,
    student,
    access,
}: StudentDetailTabProps) => {
    const [
        readiness,
        installments,
        theoryPractice,
        completionCertificate,
        completionPackage,
        courseClosure,
    ] = await Promise.all([
        getSchoolStudentReadiness(schoolSlug, courseUuid),
        getSchoolStudentInstallments(schoolSlug, courseUuid),
        getSchoolStudentTheoryPractice(schoolSlug, courseUuid),
        getSchoolStudentCompletionCertificate(schoolSlug, courseUuid),
        getSchoolStudentCompletionPackage(schoolSlug, courseUuid),
        getSchoolStudentCourseClosure(schoolSlug, courseUuid),
    ]);
    if (!readiness) notFound();

    return (
        <div className="space-y-4">
            <CourseReadinessCard
                readiness={readiness}
                editable={access.canManageStudents}
                viewerIsLearner={false}
                formAction={
                    access.canManageStudents
                        ? updateStudentReadiness.bind(
                              null,
                              schoolSlug,
                              courseUuid,
                          )
                        : undefined
                }
                documentAction={
                    access.canManageDocuments
                        ? (document) => (
                              <DocumentActionsDialog
                                  schoolSlug={schoolSlug}
                                  document={document}
                                  description={student.fullName}
                              />
                          )
                        : undefined
                }
            />
            <StudentCoursePaymentsCard payments={student.payments} />
            <StudentInstallmentsCard
                summary={installments}
                schoolSlug={schoolSlug}
                courseUuid={courseUuid}
                canManage={access.canManageStudents}
            />
            <StudentCourseExamsCard exams={student.exams} />
            <StudentTheoryPracticeCard signal={theoryPractice} />
            <StudentCourseCompletionSection
                certificateState={completionCertificate}
                closedAt={courseClosure?.closedAt ?? null}
            >
                <StudentCompletionCertificateCard
                    state={completionCertificate}
                    schoolSlug={schoolSlug}
                    courseUuid={courseUuid}
                />
                <StudentCompletionPackageCard
                    packageState={completionPackage}
                    schoolSlug={schoolSlug}
                    courseUuid={courseUuid}
                />
                <StudentCourseClosureCard
                    state={courseClosure}
                    schoolSlug={schoolSlug}
                    courseUuid={courseUuid}
                    canClose={completionCertificate?.canIssue ?? false}
                    completionRequirements={
                        completionCertificate?.requirements ?? []
                    }
                    closureWarnings={getClosureWarnings(completionPackage)}
                />
            </StudentCourseCompletionSection>
        </div>
    );
};
