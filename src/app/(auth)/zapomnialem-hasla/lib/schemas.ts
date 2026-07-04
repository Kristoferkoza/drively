import { z } from 'zod';

type Translate = (key: string) => string;

export const createPasswordResetRequestSchema = (t: Translate) =>
    z.object({
        email: z
            .string()
            .trim()
            .pipe(z.email({ error: t('invalidEmail') })),
    });

export type PasswordResetRequestFormValues = z.infer<
    ReturnType<typeof createPasswordResetRequestSchema>
>;
