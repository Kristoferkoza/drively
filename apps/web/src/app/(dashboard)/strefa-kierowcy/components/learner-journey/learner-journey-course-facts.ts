import 'server-only';

import { getMyCourses } from '@/app/(dashboard)/moje-kursy/lib/api/courses';

import { pickCurrentCourse } from '../../lib/panel/panel-course';
import type { LearnerJourneyCourseFacts } from './learner-journey-profile';

// The panel hub and the public plan page ask for the same reduction. A learner
// with several enrolments gets the active one: the plan describes one road to
// one licence.
export const getLearnerJourneyCourseFacts =
    async (): Promise<LearnerJourneyCourseFacts | null> => {
        const courses = await getMyCourses();
        const course = pickCurrentCourse(courses);

        if (!course) return null;

        return {
            theory: {
                done: course.progress.theory.done,
                required: course.progress.theory.required,
            },
            practice: {
                done: course.progress.practice.done,
                required: course.progress.practice.required,
            },
            exams: course.exams.map((exam) => ({
                examKind: exam.examKind,
                examType: exam.examType,
                status: exam.status,
            })),
        };
    };
