import { z } from 'zod';

export const cancelLessonSchema = z.object({
    schoolUuid: z.uuid(),
    lessonUuid: z.uuid(),
    reason: z
        .string()
        .trim()
        .min(5, { error: 'Podaj powód odwołania lekcji.' })
        .max(255, { error: 'Powód może mieć maksymalnie 255 znaków.' }),
});

export type CancelLessonInput = z.output<typeof cancelLessonSchema>;
