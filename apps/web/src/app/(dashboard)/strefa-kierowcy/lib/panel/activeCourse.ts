import {
    getMyCourseReadiness,
    getMyCourses,
} from '@/app/(dashboard)/moje-kursy/lib/api';
import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import type { CourseReadiness } from '@/lib/course-readiness/schemas';

export interface DriverZonePanelData {
    course: MyCourse | null;
    readiness: CourseReadiness | null;
    /** How many courses are active, so the panel can admit it shows one of them. */
    activeCourseCount: number;
    /** True when the fetch itself failed, as opposed to there being no course. */
    failed: boolean;
}

/**
 * The one course the panel speaks about.
 *
 * A learner can hold more than one (a second category, a change of school), and
 * the panel deliberately shows the active one rather than a switcher: every
 * block here answers "what now", and two answers at once is not an answer. The
 * view says so out loud when there is more than one course.
 */
export const getDriverZonePanelData =
    async (): Promise<DriverZonePanelData> => {
        try {
            const courses = await getMyCourses();
            const activeCourses = courses.filter(
                (course) => course.status === 'ACTIVE',
            );
            const course = activeCourses[0] ?? courses[0] ?? null;

            if (!course) {
                return {
                    course: null,
                    readiness: null,
                    activeCourseCount: 0,
                    failed: false,
                };
            }

            return {
                course,
                readiness: await getMyCourseReadiness(course.uuid),
                activeCourseCount: activeCourses.length,
                failed: false,
            };
        } catch (error) {
            // The panel keeps rendering: the road and the legal alerts do not
            // need a course, and a broken fetch must not blank the screen.
            console.error('getDriverZonePanelData failed', error);

            return {
                course: null,
                readiness: null,
                activeCourseCount: 0,
                failed: true,
            };
        }
    };
