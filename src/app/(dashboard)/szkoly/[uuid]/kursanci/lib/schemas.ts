import z from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { courseExamSchema } from '@/lib/course-exams/schemas';
import { courseDocumentSchema } from '@/lib/course-readiness/schemas';
import { drivingLessonSchema } from '@/lib/lesson/schemas';
import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
} from '@/lib/schemas/transforms';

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

const studentPaymentDetailSchema = z.object({
    uuid: z.uuid(),
    status: z.enum(['SUCCEEDED', 'FAILED', 'MISSING']),
    amount: z.number().int().min(0),
    provider: z.string(),
    providerReference: z.string(),
    paidAt: dateTimeSchema.nullable(),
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
    documents: z.array(courseDocumentSchema),
    payments: z.array(studentPaymentDetailSchema),
    recentLessons: z.array(drivingLessonSchema),
    exams: z.array(courseExamSchema),
    schoolNotes: z.string(),
});

export const rawSchoolStudentsResponseSchema = createRawSchema(
    schoolStudentsResponseSchema,
);
export const rawSchoolStudentDetailSchema = createRawSchema(
    schoolStudentDetailSchema,
);

export type SchoolStudent = z.infer<typeof schoolStudentSchema>;
export type SchoolStudentsResponse = z.infer<
    typeof schoolStudentsResponseSchema
>;
export type SchoolStudentDetail = z.infer<typeof schoolStudentDetailSchema>;
export type CourseProgressSection = z.infer<typeof courseProgressSectionSchema>;
