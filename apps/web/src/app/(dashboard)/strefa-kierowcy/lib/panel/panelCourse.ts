import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';

// One course, not a switcher: every block answers what to do now, and two
// answers at once is not an answer. The earliest start is the course closest to
// its exam; whatever the API listed first pointed at the wrong category.
export const pickPanelCourse = (courses: MyCourse[]): MyCourse | null => {
    const active = courses.filter((course) => course.status === 'ACTIVE');
    const pool = active.length > 0 ? active : courses;

    return pool.reduce<MyCourse | null>(
        (earliest, course) =>
            !earliest || course.startedAt < earliest.startedAt
                ? course
                : earliest,
        null,
    );
};
