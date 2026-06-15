import { getSelectedCourseVariant } from '../../lib/course-variant-selection';
import type { SchoolCourse } from '../../lib/schemas';

export const pickAllowedCheckoutSelections = ({
    course,
    instructorUuid,
    variantUuid,
}: {
    course: SchoolCourse;
    instructorUuid: string;
    variantUuid: string;
}) => {
    const allowedInstructors = new Set(course.instructors.map((i) => i.uuid));
    const selectedVariant = getSelectedCourseVariant(course, variantUuid);

    const selectedInstructorUuid = allowedInstructors.has(instructorUuid)
        ? instructorUuid
        : null;

    return {
        selectedInstructorUuid,
        selectedVariant,
        selectedVariantUuid: selectedVariant?.uuid ?? null,
    };
};
