import { notFound } from 'next/navigation';

import { Users } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import {
    getSchoolEnrollmentDocumentationCard,
    getSchoolLessonSchedulingOptions,
} from '../../lib/api';
import { StudentCourseDetails } from '../components/StudentCourseDetails';
import { uploadSchoolCourseDocument } from '../dokumenty/lib/actions';
import { updateStudentReadiness } from '../lib/actions';
import {
    getSchoolStudent,
    getSchoolStudentCompletionCertificate,
    getSchoolStudentCompletionPackage,
    getSchoolStudentCourseClosure,
    getSchoolStudentInstallments,
    getSchoolStudentInstructorOptions,
    getSchoolStudentReadiness,
    getSchoolStudentTheoryPractice,
} from '../lib/api';
import type { StudentDetailTabValue } from '../lib/constants';

interface StudentDetailsPageContentProps {
    slug: string;
    courseuuid: string;
    activeTab: StudentDetailTabValue;
    openSchedulingOnMount?: boolean;
}

export const StudentDetailsPageContent = async ({
    slug,
    courseuuid,
    activeTab,
    openSchedulingOnMount = false,
}: StudentDetailsPageContentProps) => {
    const access = await getSchoolAccessOrNotFound(slug, {
        requireCapabilitiesAny: ['students:view'],
    });
    const [
        student,
        readiness,
        instructorOptions,
        documentationCard,
        completionCertificate,
        courseClosure,
        installments,
        completionPackage,
        theoryPractice,
    ] = await Promise.all([
        getSchoolStudent(slug, courseuuid),
        getSchoolStudentReadiness(slug, courseuuid),
        access.canManageStudents
            ? getSchoolStudentInstructorOptions(slug, courseuuid)
            : Promise.resolve(null),
        getSchoolEnrollmentDocumentationCard(slug, courseuuid),
        getSchoolStudentCompletionCertificate(slug, courseuuid),
        getSchoolStudentCourseClosure(slug, courseuuid),
        getSchoolStudentInstallments(slug, courseuuid),
        getSchoolStudentCompletionPackage(slug, courseuuid),
        getSchoolStudentTheoryPractice(slug, courseuuid),
    ]);
    if (!student || !readiness) notFound();

    const lessonSchedulingOptions = access.canManageLessons
        ? await getSchoolLessonSchedulingOptions(slug, student.category)
        : null;

    const updateReadinessAction = updateStudentReadiness.bind(
        null,
        slug,
        courseuuid,
    );

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Szczegóły kursanta"
                icon={Users}
                iconColor="navy"
                backLinkHref={schoolRoutes.students.format({
                    schoolSlug: slug,
                })}
                backLinkText="Wróć do kursantów"
            />

            <StudentCourseDetails
                schoolSlug={slug}
                courseUuid={courseuuid}
                activeTab={activeTab}
                student={student}
                readiness={readiness}
                canManageReadiness={access.canManageStudents}
                canManageInstructor={Boolean(instructorOptions)}
                canManageLessons={access.canManageLessons}
                openSchedulingOnMount={openSchedulingOnMount}
                canOpenChat={access.canManageStudents || access.canTeachLessons}
                instructorOptions={instructorOptions?.options ?? []}
                lessonSchedulingOptions={lessonSchedulingOptions}
                documentationCard={documentationCard}
                completionCertificate={completionCertificate}
                courseClosure={courseClosure}
                installments={installments}
                completionPackage={completionPackage}
                theoryPractice={theoryPractice}
                canCloseCourse={completionCertificate?.canIssue ?? false}
                updateReadinessAction={updateReadinessAction}
                uploadDocumentAction={
                    // L26-FRM-01: uploading a document is a permission of the
                    // Documents module, just like on the backend side. Gating
                    // on managing students was a second mechanism for the same
                    // action and hid the button from someone the backend
                    // allows to perform it.
                    access.canManageDocuments
                        ? uploadSchoolCourseDocument.bind(null, slug)
                        : undefined
                }
            />
        </div>
    );
};
