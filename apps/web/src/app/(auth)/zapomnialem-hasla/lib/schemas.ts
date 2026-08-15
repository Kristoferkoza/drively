import { z } from 'zod';

export const passwordResetRequestSchema = z.object({
    email: z
        .string()
        .trim()
        .min(1, { error: 'Podaj adres e-mail' })
        .pipe(z.email({ error: 'Podaj poprawny adres e-mail' })),
});

export type PasswordResetRequestFormValues = z.infer<
    typeof passwordResetRequestSchema
>;
