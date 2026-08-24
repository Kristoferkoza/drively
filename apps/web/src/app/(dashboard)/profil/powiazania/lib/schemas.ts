import { z } from 'zod';

import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
} from '@/lib/schemas/transforms';

const courseStatusSchema = z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE']);

const progressPartSchema = z.object({
    done: z.number(),
    required: z.number(),
});

const studentCourseSchema = z.object({
    uuid: z.string(),
    category: z.string().min(1),
    courseLabel: z.string().optional(),

    status: courseStatusSchema,

    school: z.object({
        name: z.string().min(1),
        city: z.string().min(1),
    }),

    instructor: z.object({
        name: z.string().min(1),
        phone: z.string().min(1).nullable().optional(),
    }),

    startedAt: dateSchema,
    lastLessonAt: dateTimeSchema.nullable(),
    /**
     * `nextLessonAt` on the enrollment is a snapshot written when a lesson is
     * closed, so it keeps pointing at a lesson nobody settled: this card showed
     * "Kolejne: 15.08" on 16 August. `nextLesson` is resolved per request from
     * the lessons still ahead, which is the same source the course list uses.
     */
    nextLesson: z
        .object({ date: dateSchema, startTime: z.string().min(1) })
        .nullable(),

    progress: z.object({
        theory: progressPartSchema,
        firstAid: progressPartSchema,
        practice: progressPartSchema,
    }),
});

const instructorAffiliationSchema = z.object({
    uuid: z.string(),
    name: z.string().min(1),
    city: z.string().min(1),

    categories: z.array(z.string().min(1)).default([]),
    activeStudents: z.number().optional(),
    nextLessonAt: dateTimeSchema.nullable().optional(),

    permissions: z.array(z.string().min(1)).default([]),
});

// QA-WEB-042: a request still waiting on a school is a distinct state from
// having no affiliations at all - this section used to show the same "Brak
// współprac" empty state for both.
const pendingJoinRequestSchema = z.object({
    uuid: z.string(),
    schoolName: z.string().min(1),
    schoolCity: z.string().min(1),
    requestDate: dateTimeSchema,
});

const userConnectionsSchema = z.object({
    studentCourses: z.array(studentCourseSchema).default([]),
    instructorAffiliations: z.array(instructorAffiliationSchema).default([]),
    pendingJoinRequests: z.array(pendingJoinRequestSchema).default([]),
});

export const rawUserConnectionsSchema = createRawSchema(userConnectionsSchema);

export type StudentCourse = z.output<typeof studentCourseSchema>;
export type InstructorAffiliation = z.output<
    typeof instructorAffiliationSchema
>;
export type PendingJoinRequest = z.output<typeof pendingJoinRequestSchema>;
export type UserConnections = z.output<typeof userConnectionsSchema>;
export type CourseStatus = z.output<typeof courseStatusSchema>;
