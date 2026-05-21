import z from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { createRawSchema, dateSchema, timeSchema } from '@/lib/schemas/transforms';

export const workLessonStatusSchema = z.preprocess(
    (value: unknown) => (typeof value === 'string' ? value.toLowerCase() : value),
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
    studentEmail: z.string().email().optional(),
    instructorName: z.string().min(1),
    vehicleName: z.string().min(1),

    category: licenseCategoryCodeSchema,
    schoolUuid: z.uuid(),
    schoolName: z.string().min(1),
    courseEnrollmentUuid: z.uuid(),
    canComplete: z.boolean().default(false),
});

export const drivingLessonsSchema = z.array(drivingLessonSchema);
export const rawDrivingLessonsSchema = createRawSchema(drivingLessonsSchema);

export type DrivingLesson = z.infer<typeof drivingLessonSchema>;
