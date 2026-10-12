import { z } from 'zod';

// Whole złoty per hour, as the backend stores it; an empty field clears the rate.
export const instructorRateFormSchema = z.object({
    schoolSlug: z.string().min(1),
    instructorUuid: z.string().min(1),
    hourlyRate: z
        .string()
        .trim()
        .refine(
            (value) => value === '' || /^\d+$/.test(value),
            'Podaj stawkę w pełnych złotych, bez groszy.',
        ),
});

export type InstructorRateInput = z.infer<typeof instructorRateFormSchema>;
