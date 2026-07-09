import type { CourseVariant, SchoolCourse } from './schemas';

export const getDefaultCourseVariant = (
    course: SchoolCourse,
): CourseVariant | null => {
    if (course.variants.length === 0) return null;

    return (
        course.variants.find(
            (variant) => variant.isDefault && variant.acceptsEnrollments,
        ) ??
        course.variants.find((variant) => variant.acceptsEnrollments) ??
        course.variants[0] ??
        null
    );
};

export const getSelectedCourseVariant = (
    course: SchoolCourse,
    variantUuid: string,
): CourseVariant | null => {
    if (!variantUuid) return getDefaultCourseVariant(course);

    return (
        course.variants.find(
            (variant) =>
                variant.uuid === variantUuid && variant.acceptsEnrollments,
        ) ?? getDefaultCourseVariant(course)
    );
};

export const getCoursePrice = (
    course: SchoolCourse,
    selectedVariant: CourseVariant | null,
) => selectedVariant?.price ?? course.price;

export const getCourseTheoryHours = (
    course: SchoolCourse,
    selectedVariant: CourseVariant | null,
) => selectedVariant?.theoryHours ?? course.theoryHours;

export const getCoursePracticeHours = (
    course: SchoolCourse,
    selectedVariant: CourseVariant | null,
) => selectedVariant?.practiceHours ?? course.practiceHours;
