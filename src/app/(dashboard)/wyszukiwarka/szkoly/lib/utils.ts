import type { LicenseCategoryCode } from '@/lib/category';
import type { DrivingSchoolDetails } from '@/lib/school/schemas';

type Course = DrivingSchoolDetails['courses'][number];

export const pickCourse = (
    courses: Course[],
    selectedCategory: LicenseCategoryCode | null,
): Course | null => {
    if (!courses?.length) return null;

    if (selectedCategory) {
        return courses.find((c) => c.category === selectedCategory) ?? null;
    }

    return courses.reduce<Course>(
        (min, c) => (c.basePrice < min.basePrice ? c : min),
        courses[0],
    );
};
