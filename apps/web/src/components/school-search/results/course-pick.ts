import type { Course, CourseVariant } from '@/components/school-search/schemas';

import type { LicenseCategoryCode } from '@/lib/category';

export const pickCourse = (
    courses: Course[],
    selectedCategory: LicenseCategoryCode | null,
): Course | null => {
    if (!courses?.length) return null;

    if (selectedCategory) {
        return courses.find((c) => c.category === selectedCategory) ?? null;
    }

    return courses.reduce<Course>((min, c) => {
        const coursePrice = getCourseLowestPrice(c);
        const minPrice = getCourseLowestPrice(min);

        return coursePrice < minPrice ? c : min;
    }, courses[0]);
};

export const getDefaultCourseVariant = (
    course: Course,
): CourseVariant | null => {
    if (!course.variants.length) return null;

    return (
        course.variants.find((variant) => variant.isDefault) ??
        course.variants[0]
    );
};

export const getCourseLowestPrice = (course: Course) => {
    const variantPrices = course.variants.map((variant) => variant.price);

    return Math.min(course.basePrice, ...variantPrices);
};
