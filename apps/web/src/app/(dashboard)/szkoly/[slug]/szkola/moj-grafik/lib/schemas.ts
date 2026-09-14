import { z } from 'zod';

export const preferredLessonDurationFormSchema = z.object({
    schoolSlug: z.string().min(1),
    instructorUuid: z.string().min(1),
    preferredLessonDurationMinutes: z
        .string()
        .pipe(z.enum(['60', '90', '120'])),
});
