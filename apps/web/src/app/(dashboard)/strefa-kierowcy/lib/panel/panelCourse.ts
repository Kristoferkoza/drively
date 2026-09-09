import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';

// A learner can hold more than one course, and the panel deliberately shows one
// rather than a switcher: every block answers "what now", and two answers at
// once is not an answer. The header says which one it picked, so the pick has
// to match the sentence. The earliest start is the course closest to its exam;
// taking whatever the API listed first pointed at the wrong category.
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
