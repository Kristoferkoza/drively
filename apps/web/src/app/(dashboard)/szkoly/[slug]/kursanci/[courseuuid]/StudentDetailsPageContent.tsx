import { notFound } from 'next/navigation';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import {
    getSchoolEnrollmentDocumentationCard,
    getSchoolLessonSchedulingOptions,
} from '../../lib/api';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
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
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['students:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }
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
            {/* The person is the subject of this screen, so the person is the
                page title. "Szczegóły kursanta" named the kind of page, not the
                object, and pushed the only name that matters into a card. */}
            <DashboardHeader
                title={student.fullName}
                description={
                    student.courseLabel || `Kurs kategorii ${student.category}`
                }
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
