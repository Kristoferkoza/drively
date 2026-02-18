import { parseCsvUnique } from '@/utils/csv';

import type { SchoolCourse } from '../../lib/schemas';

export const pickAllowedCheckoutSelections = ({
    course,
    extrasCsv,
    instructorUuid,
}: {
    course: SchoolCourse;
    extrasCsv: string;
    instructorUuid: string;
}) => {
    const allowedExtras = new Set(course.courseExtras.map((e) => e.uuid));
    const allowedInstructors = new Set(course.instructors.map((i) => i.uuid));

    const selectedExtraUuids = parseCsvUnique(extrasCsv).filter((uuid) =>
        allowedExtras.has(uuid),
    );

    const selectedInstructorUuid = allowedInstructors.has(instructorUuid)
        ? instructorUuid
        : null;

    return {
        selectedExtraUuids,
        selectedInstructorUuid,
    };
};
