import z from 'zod';

export const workLessonStatusSchema = z.enum([
    'scheduled',
    'completed',
    'cancelled',
]);

export type WorkLessonStatus = z.infer<typeof workLessonStatusSchema>;
