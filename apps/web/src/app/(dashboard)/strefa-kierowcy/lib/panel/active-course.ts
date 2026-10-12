import { cache } from 'react';

import {
    getMyCourseReadiness,
    getMyCourses,
} from '@/app/(dashboard)/moje-kursy/lib/api/courses';
import { getMyCourseLessonCards } from '@/app/(dashboard)/moje-kursy/lib/api/lessons';
import type {
    MyCourse,
    MyCourseLessonCard,
} from '@/app/(dashboard)/moje-kursy/lib/schemas';
import type { CourseReadiness } from '@/lib/course-readiness/schemas';

import { activeCourses, pickCurrentCourse } from './panel-course';

export interface DriverZonePanelData {
    course: MyCourse | null;
    readiness: CourseReadiness | null;
    /** Cards awaiting the learner's signature, a move in "Co teraz?". */
    lessonCards: MyCourseLessonCard[];
    /** How many courses are active, so the panel can admit it shows one of them. */
    activeCourseCount: number;
    /** True when the fetch itself failed, as opposed to there being no course. */
    failed: boolean;
}

/** Cached per request: the panel, the home course block and the home theory block all ask for it. */
export const getDriverZonePanelData = cache(
    async (): Promise<DriverZonePanelData> => {
        try {
            const courses = await getMyCourses();
            const active = activeCourses(courses);
            const course = pickCurrentCourse(courses);

            if (!course) {
                return {
                    course: null,
                    readiness: null,
                    lessonCards: [],
                    activeCourseCount: 0,
                    failed: false,
                };
            }

            const [readiness, lessonCards] = await Promise.all([
                getMyCourseReadiness(course.uuid),
                getMyCourseLessonCards(course.uuid),
            ]);

            return {
                course,
                readiness,
                lessonCards,
                activeCourseCount: active.length,
                failed: false,
            };
        } catch (error) {
            // The panel keeps rendering: the road and the legal alerts do not
            // need a course, and a broken fetch must not blank the screen.
            console.error('getDriverZonePanelData failed', error);

            return {
                course: null,
                readiness: null,
                lessonCards: [],
                activeCourseCount: 0,
                failed: true,
            };
        }
    },
);
