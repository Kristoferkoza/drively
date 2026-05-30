import z from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import {
    createRawSchema,
    dateSchema,
    timeSchema,
} from '@/lib/schemas/transforms';

export const workLessonStatusSchema = z.preprocess(
    (value: unknown) =>
        typeof value === 'string' ? value.toLowerCase() : value,
    z.enum(['scheduled', 'completed', 'cancelled']),
);

export type WorkLessonStatus = z.infer<typeof workLessonStatusSchema>;

export const drivingLessonSchema = z.object({
    uuid: z.uuid(),
    status: workLessonStatusSchema,

    date: dateSchema,
    startTime: timeSchema,
    endTime: timeSchema,

    studentName: z.string().min(1),
    studentEmail: z.email().optional(),
    instructorName: z.string().min(1),
    vehicleName: z.string().min(1),

    category: licenseCategoryCodeSchema,
    schoolUuid: z.uuid(),
    schoolName: z.string().min(1),
    courseEnrollmentUuid: z.uuid(),
    instructorUuid: z.uuid().nullable().optional(),
    vehicleUuid: z.uuid().nullable().optional(),
    practiceUnits: z.number().int().min(1).default(1),
    cancellationReason: z.string().default(''),
    canComplete: z.boolean().default(false),
    canReschedule: z.boolean().default(false),
    canCancel: z.boolean().default(false),
});

export const drivingLessonsSchema = z.array(drivingLessonSchema);

export const drivingLessonListResponseSchema = z.object({
    items: drivingLessonsSchema,
    totalCount: z.number().int().min(0),
});

export const rawDrivingLessonsSchema = createRawSchema(drivingLessonsSchema);
export const rawDrivingLessonListResponseSchema = createRawSchema(
    drivingLessonListResponseSchema,
);

const lessonSchedulingStudentOptionSchema = z.object({
    uuid: z.uuid(),
    name: z.string().min(1),
    email: z.email(),
    category: licenseCategoryCodeSchema,
});

const lessonSchedulingInstructorOptionSchema = z.object({
    uuid: z.uuid(),
    name: z.string().min(1),
    email: z.email(),
    categories: z.array(licenseCategoryCodeSchema),
});

const lessonSchedulingVehicleOptionSchema = z.object({
    uuid: z.uuid(),
    name: z.string().min(1),
    category: licenseCategoryCodeSchema,
});

export const lessonSchedulingOptionsSchema = z.object({
    students: z.array(lessonSchedulingStudentOptionSchema),
    instructors: z.array(lessonSchedulingInstructorOptionSchema),
    vehicles: z.array(lessonSchedulingVehicleOptionSchema),
});

export const rawLessonSchedulingOptionsSchema = createRawSchema(
    lessonSchedulingOptionsSchema,
);

export type DrivingLesson = z.infer<typeof drivingLessonSchema>;
export type DrivingLessonListResponse = z.infer<
    typeof drivingLessonListResponseSchema
>;
export type LessonSchedulingOptions = z.infer<
    typeof lessonSchedulingOptionsSchema
>;
