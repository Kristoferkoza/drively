import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';

/** On now, as opposed to finished, cancelled or on hold. */
export const activeCourses = (courses: MyCourse[]): MyCourse[] =>
    courses.filter((course) => course.status === 'ACTIVE');

// One course, not a switcher: every block answers what to do now, and two
// answers at once is not an answer. The mobile feed keeps the same rule in
// `src/features/feed/tasks.ts`, pinned by validate-current-course-parity.mjs.
export function pickCurrentCourse(courses: MyCourse[]): MyCourse | null {
    const active = activeCourses(courses);
    const pool = active.length > 0 ? active : courses;

    // The earliest start is the course closest to its exam; a tie goes to the
    // lower uuid so web and mobile land on the same one, not on API order.
    return (
        [...pool]
            .sort((a, b) => {
                if (a.startedAt < b.startedAt) return -1;
                if (b.startedAt < a.startedAt) return 1;
                return a.uuid.localeCompare(b.uuid);
            })
            .at(0) ?? null
    );
}
