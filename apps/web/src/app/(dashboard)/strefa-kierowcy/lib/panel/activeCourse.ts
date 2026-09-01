import { cache } from 'react';

import {
    getMyCourseReadiness,
    getMyCourses,
} from '@/app/(dashboard)/moje-kursy/lib/api';
import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import type { CourseReadiness } from '@/lib/course-readiness/schemas';

import { pickPanelCourse } from './panelCourse';

export interface DriverZonePanelData {
    course: MyCourse | null;
    readiness: CourseReadiness | null;
    /** How many courses are active, so the panel can admit it shows one of them. */
    activeCourseCount: number;
    /** True when the fetch itself failed, as opposed to there being no course. */
    failed: boolean;
}

/**
 * Cached per request: the driver zone panel, the home course block and the home
 * theory block (which needs the category the learner is actually taking) all
 * ask for it, and without this that is three trips for one screen.
 */
export const getDriverZonePanelData = cache(
    async (): Promise<DriverZonePanelData> => {
        try {
            const courses = await getMyCourses();
            const activeCourses = courses.filter(
                (course) => course.status === 'ACTIVE',
            );
            const course = pickPanelCourse(courses);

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
    },
);
