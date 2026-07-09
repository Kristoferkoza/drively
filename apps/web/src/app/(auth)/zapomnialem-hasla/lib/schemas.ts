import { z } from 'zod';

export const passwordResetRequestSchema = z.object({
    email: z
        .string()
        .trim()
        .pipe(z.email({ error: 'Podaj poprawny adres email' })),
});

export type PasswordResetRequestFormValues = z.infer<
    typeof passwordResetRequestSchema
>;
