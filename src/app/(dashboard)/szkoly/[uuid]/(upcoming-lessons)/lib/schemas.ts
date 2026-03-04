import { z } from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { timeSchema } from '@/lib/schemas/transforms';

export const workLessonStatusSchema = z.enum([
    'scheduled',
    'completed',
    'cancelled',
]);

export type WorkLessonStatus = z.infer<typeof workLessonStatusSchema>;

export const workLessonSchema = z.object({
    uuid: z.uuid(),
    status: workLessonStatusSchema,

    startTime: timeSchema,
    endTime: timeSchema,

    studentName: z.string().min(1),
    instructorName: z.string().min(1),
    vehicleName: z.string().min(1),

    category: licenseCategoryCodeSchema,
});

export type WorkLesson = z.infer<typeof workLessonSchema>;

export const workLessonsSchema = z.array(workLessonSchema);
