import { z } from 'zod';

import { courseExamSchema } from '@/lib/course-exams/schemas';
import { drivingLessonSchema } from '@/lib/lesson/schemas';
import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
} from '@/lib/schemas/transforms';

export const courseStatusSchema = z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE']);
export const coursePaymentStatusSchema = z.enum(['SUCCEEDED', 'FAILED']);

export const progressPartSchema = z.object({
    done: z.number(),
    required: z.number(),
});

export const coursePaymentSchema = z.object({
    status: coursePaymentStatusSchema,
    amount: z.number(),
    provider: z.string().min(1),
    providerReference: z.string().min(1),
    paidAt: dateTimeSchema.nullable(),
});

export const myCourseSchema = z.object({
    uuid: z.uuid(),
    category: z.string().min(1),
    courseLabel: z.string().optional(),
    courseOfferUuid: z.uuid().nullable(),
    status: courseStatusSchema,

    school: z.object({
        uuid: z.uuid(),
        name: z.string().min(1),
        city: z.string().min(1),
        phone: z.string().optional(),
        email: z.string().optional(),
    }),

    instructor: z.object({
        name: z.string().min(1),
        phone: z.string().min(1).nullable().optional(),
    }),

    startedAt: dateSchema,
    lastLessonAt: dateTimeSchema.nullable(),
    nextLessonAt: dateTimeSchema.nullable(),
    nextLesson: drivingLessonSchema.nullable(),

    selectedExtraUuids: z.array(z.string()).default([]),
    totalPrice: z.number(),

    progress: z.object({
        theory: progressPartSchema,
        firstAid: progressPartSchema,
        practice: progressPartSchema,
    }),

    payment: coursePaymentSchema.nullable(),
    exams: z.array(courseExamSchema).default([]),
});

export const myCoursesSchema = z.array(myCourseSchema);
export const rawMyCoursesSchema = createRawSchema(myCoursesSchema);
export const rawMyCourseSchema = createRawSchema(myCourseSchema);

export type CourseStatus = z.output<typeof courseStatusSchema>;
export type CoursePaymentStatus = z.output<typeof coursePaymentStatusSchema>;
export type MyCourse = z.output<typeof myCourseSchema>;
export type ProgressPart = z.output<typeof progressPartSchema>;
