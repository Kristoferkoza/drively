import { parseCsvUnique } from '@/utils/csv';

import { getSelectedCourseVariant } from '../../lib/course-variant-selection';
import type { SchoolCourse } from '../../lib/schemas';

export const pickAllowedCheckoutSelections = ({
    course,
    extrasCsv,
    instructorUuid,
    variantUuid,
}: {
    course: SchoolCourse;
    extrasCsv: string;
    instructorUuid: string;
    variantUuid: string;
}) => {
    const allowedExtras = new Set(course.courseExtras.map((e) => e.uuid));
    const allowedInstructors = new Set(course.instructors.map((i) => i.uuid));
    const selectedVariant = getSelectedCourseVariant(course, variantUuid);

    const selectedExtraUuids = parseCsvUnique(extrasCsv).filter((uuid) =>
        allowedExtras.has(uuid),
    );

    const selectedInstructorUuid = allowedInstructors.has(instructorUuid)
        ? instructorUuid
        : null;

    return {
        selectedExtraUuids,
        selectedInstructorUuid,
        selectedVariant,
        selectedVariantUuid: selectedVariant?.uuid ?? null,
    };
};
