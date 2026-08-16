import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';

/**
 * The one course the panel speaks about.
 *
 * A learner can hold more than one (a second category, a change of school), and
 * the panel deliberately shows one of them rather than a switcher: every block
 * here answers "what now", and two answers at once is not an answer. The header
 * says out loud which one it picked, so the pick has to match the sentence.
 *
 * The earliest start is the course closest to its exam. Taking whatever the API
 * listed first pointed a learner at the category they had just signed up for,
 * under a sentence saying the opposite.
 */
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
