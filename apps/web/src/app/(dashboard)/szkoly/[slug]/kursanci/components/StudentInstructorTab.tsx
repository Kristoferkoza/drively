import { getSchoolStudentInstructorOptions } from '../lib/api/instructor';
import type { StudentDetailTabProps } from './StudentCourseDetails';
import { StudentInstructorCard } from './StudentInstructorCard';

export const StudentInstructorTab = async ({
    schoolSlug,
    courseUuid,
    student,
    access,
}: StudentDetailTabProps) => {
    const instructorOptions = access.canManageStudents
        ? await getSchoolStudentInstructorOptions(schoolSlug, courseUuid)
        : null;

    return (
        <StudentInstructorCard
            schoolSlug={schoolSlug}
            courseUuid={courseUuid}
            instructor={student.instructor}
            waitEstimate={student.waitEstimate}
            assignmentHistory={student.instructorAssignmentHistory}
            assignmentProposals={student.instructorAssignmentProposals}
            instructorOptions={instructorOptions?.options ?? []}
            canManageInstructor={Boolean(instructorOptions)}
        />
    );
};
