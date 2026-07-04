import { z } from 'zod';

type Translate = (key: string) => string;

export const createLoginSchema = (t: Translate) =>
    z.object({
        email: z
            .string()
            .trim()
            .pipe(z.email({ error: t('invalidEmail') })),
        password: z.string().min(10, { error: t('passwordTooShort') }),
    });

export type LoginFormValues = z.infer<ReturnType<typeof createLoginSchema>>;
