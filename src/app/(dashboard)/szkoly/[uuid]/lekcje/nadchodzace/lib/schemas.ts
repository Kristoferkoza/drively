import { z } from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { workLessonStatusSchema } from '@/lib/lesson/schemas';
import { dateSchema, timeSchema } from '@/lib/schemas/transforms';

export const lessonSchema = z.object({
    uuid: z.uuid(),
    status: workLessonStatusSchema,

    date: dateSchema,
    startTime: timeSchema,
    endTime: timeSchema,

    studentName: z.string(),
    vehicleName: z.string(),

    category: licenseCategoryCodeSchema,
});

export type Lesson = z.infer<typeof lessonSchema>;

export const lessonsSchema = z.array(lessonSchema);
