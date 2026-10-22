import { z } from 'zod';

import { preferredLessonDurationFieldSchema } from '@/lib/lesson/preferred-lesson-duration';

export const preferredLessonDurationFormSchema = z.object({
    schoolSlug: z.string().min(1),
    instructorUuid: z.string().min(1),
    preferredLessonDurationMinutes: preferredLessonDurationFieldSchema,
});
