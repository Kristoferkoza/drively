import { notFound } from 'next/navigation';

import { Users } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolLessonSchedulingOptions } from '../../lib/api';
import { StudentCourseDetails } from '../components/StudentCourseDetails';
import { uploadSchoolCourseDocument } from '../dokumenty/lib/actions';
import { updateStudentReadiness } from '../lib/actions';
import {
    getSchoolStudent,
    getSchoolStudentInstructorOptions,
    getSchoolStudentReadiness,
} from '../lib/api';
import type { StudentDetailTabValue } from '../lib/constants';

interface StudentDetailsPageContentProps {
    uuid: string;
    courseuuid: string;
    activeTab: StudentDetailTabValue;
}

export const StudentDetailsPageContent = async ({
    uuid,
    courseuuid,
    activeTab,
}: StudentDetailsPageContentProps) => {
    const access = await getSchoolAccessOrNotFound(uuid, {
        requireCapabilitiesAny: ['students:view'],
    });
    const [student, readiness, instructorOptions] = await Promise.all([
        getSchoolStudent(uuid, courseuuid),
        getSchoolStudentReadiness(uuid, courseuuid),
        access.canManageStudents
            ? getSchoolStudentInstructorOptions(uuid, courseuuid)
            : Promise.resolve(null),
    ]);
    if (!student || !readiness) notFound();

    const lessonSchedulingOptions = access.canManageLessons
        ? await getSchoolLessonSchedulingOptions(uuid, student.category)
        : null;

    const updateReadinessAction = updateStudentReadiness.bind(
        null,
        uuid,
        courseuuid,
    );

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Szczegóły kursanta"
                icon={Users}
                iconColor="navy"
                backLinkHref={schoolRoutes.students.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do kursantów"
            />

            <StudentCourseDetails
                schoolUuid={uuid}
                courseUuid={courseuuid}
                activeTab={activeTab}
                student={student}
                readiness={readiness}
                canManageReadiness={access.canManageStudents}
                canManageInstructor={Boolean(instructorOptions)}
                canManageLessons={access.canManageLessons}
                canOpenChat={access.canManageStudents || access.canTeachLessons}
                instructorOptions={instructorOptions?.options ?? []}
                lessonSchedulingOptions={lessonSchedulingOptions}
                updateReadinessAction={updateReadinessAction}
                uploadDocumentAction={
                    access.canManageStudents
                        ? uploadSchoolCourseDocument.bind(null, uuid)
                        : undefined
                }
            />
        </div>
    );
};
