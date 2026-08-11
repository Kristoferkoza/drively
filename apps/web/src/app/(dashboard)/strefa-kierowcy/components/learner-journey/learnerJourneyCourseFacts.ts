import 'server-only';

import { getMyCourses } from '@/app/(dashboard)/moje-kursy/lib/api';

import type { LearnerJourneyCourseFacts } from './learnerJourneyProfile';

/**
 * The learner's own course, reduced to the facts the plan needs.
 *
 * Both the panel hub and the public plan page ask for the same thing, so the
 * reduction lives once. A learner with several enrolments gets the active one:
 * the plan describes one road to one licence, and an archived course is not
 * where they are standing today.
 */
export const getLearnerJourneyCourseFacts =
    async (): Promise<LearnerJourneyCourseFacts | null> => {
        const courses = await getMyCourses();
        const course =
            courses.find((item) => item.status === 'ACTIVE') ?? courses[0];

        if (!course) return null;

        return {
            category: course.category,
            city: course.school.city,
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
