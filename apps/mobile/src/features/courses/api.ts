import { z } from 'zod';

import { apiFetch } from '@/lib/api/client';

export const courseStatusSchema = z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE']);
export type CourseStatus = z.infer<typeof courseStatusSchema>;

// Subset of GET /api/v1/schools/my-courses/ (backend CourseEnrollmentSerializer,
// camelCase) the course list renders. Zod strips the many unused fields
// (instructor, exams, chat, payment, ...); the full shape lands in libs/shared
// when the course-detail screen (PR 5) needs it.
// ponytail: list-only subset now; extract + widen when a 2nd screen shares it.
const myCourseSchema = z.object({
    uuid: z.string(),
    category: z.string().min(1),
    courseLabel: z.string().optional(),
    status: courseStatusSchema,
    school: z.object({
        name: z.string().min(1),
        city: z.string().min(1),
    }),
    nextLessonAt: z.string().nullable(),
    progress: z.object({
        practice: z.object({
            done: z.number(),
            required: z.number(),
        }),
    }),
});
const myCoursesSchema = z.array(myCourseSchema);

export type MyCourse = z.infer<typeof myCourseSchema>;

export function fetchMyCourses(): Promise<MyCourse[]> {
    return apiFetch('/api/v1/schools/my-courses/').then((data) =>
        myCoursesSchema.parse(data),
    );
}
