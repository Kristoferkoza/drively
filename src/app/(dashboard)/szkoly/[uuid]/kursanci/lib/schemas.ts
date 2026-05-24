import z from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
} from '@/lib/schemas/transforms';
import { drivingLessonSchema } from '@/lib/lesson/schemas';

const courseProgressSectionSchema = z.object({
    done: z.number().int().min(0),
    required: z.number().int().min(0),
});

const courseProgressSchema = z.object({
    theory: courseProgressSectionSchema,
    firstAid: courseProgressSectionSchema,
    practice: courseProgressSectionSchema,
});

const coursePaymentSchema = z.object({
    status: z.enum(['SUCCEEDED', 'FAILED', 'MISSING']),
    amount: z.number().int().min(0),
    paidAt: dateTimeSchema.nullable(),
});

const studentInstructorSchema = z.object({
    name: z.string(),
    phone: z.string().nullable(),
    assigned: z.boolean(),
});

const studentLessonStatsSchema = z.object({
    scheduled: z.number().int().min(0),
    completed: z.number().int().min(0),
    cancelled: z.number().int().min(0),
});

export const schoolStudentSchema = z.object({
    uuid: z.uuid(),
    studentUuid: z.uuid(),
    firstName: z.string(),
    lastName: z.string(),
    fullName: z.string(),
    email: z.email(),
    phoneNumber: z.string(),
    category: licenseCategoryCodeSchema,
    courseLabel: z.string(),
    status: z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE']),
    startedAt: dateSchema,
    lastLessonAt: dateTimeSchema.nullable(),
    nextLessonAt: dateTimeSchema.nullable(),
    instructor: studentInstructorSchema,
    totalPrice: z.number().int().min(0),
    progress: courseProgressSchema,
    payment: coursePaymentSchema,
    lessons: studentLessonStatsSchema,
});

export const schoolStudentsResponseSchema = z.object({
    items: z.array(schoolStudentSchema),
    totalCount: z.number().int().min(0),
});

export const schoolStudentDetailSchema = schoolStudentSchema.extend({
    recentLessons: z.array(drivingLessonSchema),
});

export const rawSchoolStudentsResponseSchema = createRawSchema(
    schoolStudentsResponseSchema,
);
export const rawSchoolStudentDetailSchema = createRawSchema(
    schoolStudentDetailSchema,
);

export type SchoolStudent = z.infer<typeof schoolStudentSchema>;
export type SchoolStudentsResponse = z.infer<typeof schoolStudentsResponseSchema>;
export type SchoolStudentDetail = z.infer<typeof schoolStudentDetailSchema>;
export type CourseProgressSection = z.infer<typeof courseProgressSectionSchema>;
