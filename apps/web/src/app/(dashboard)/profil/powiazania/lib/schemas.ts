import { z } from 'zod';

import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
} from '@/lib/schemas/transforms';

export const courseStatusSchema = z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE']);

export const progressPartSchema = z.object({
    done: z.number(),
    required: z.number(),
});

export const studentCourseSchema = z.object({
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
    nextLessonAt: dateTimeSchema.nullable(),

    progress: z.object({
        theory: progressPartSchema,
        firstAid: progressPartSchema,
        practice: progressPartSchema,
    }),
});

export const instructorAffiliationSchema = z.object({
    uuid: z.string(),
    name: z.string().min(1),
    city: z.string().min(1),

    categories: z.array(z.string().min(1)).default([]),
    activeStudents: z.number().optional(),
    nextLessonAt: dateTimeSchema.nullable().optional(),

    permissions: z.array(z.string().min(1)).default([]),
});

export const userConnectionsSchema = z.object({
    studentCourses: z.array(studentCourseSchema).default([]),
    instructorAffiliations: z.array(instructorAffiliationSchema).default([]),
});

export const rawUserConnectionsSchema = createRawSchema(userConnectionsSchema);

export type StudentCourse = z.output<typeof studentCourseSchema>;
export type InstructorAffiliation = z.output<
    typeof instructorAffiliationSchema
>;
export type UserConnections = z.output<typeof userConnectionsSchema>;
export type CourseStatus = z.output<typeof courseStatusSchema>;
