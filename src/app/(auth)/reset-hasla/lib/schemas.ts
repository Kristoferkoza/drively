import { z } from 'zod';

type Translate = (key: string) => string;

const createResetPasswordFields = (t: Translate) => ({
    newPassword: z.string().min(10, {
        error: t('passwordTooShort'),
    }),
    confirmPassword: z.string().min(10, {
        error: t('passwordTooShort'),
    }),
});

export const createResetPasswordFormSchema = (t: Translate) =>
    z
        .object(createResetPasswordFields(t))
        .refine((data) => data.newPassword === data.confirmPassword, {
            path: ['confirmPassword'],
            error: t('passwordsDoNotMatch'),
        });

export const createResetPasswordSchema = (t: Translate) =>
    z
        .object({
            uid: z.string().min(1),
            token: z.string().min(1),
            ...createResetPasswordFields(t),
        })
        .refine((data) => data.newPassword === data.confirmPassword, {
            path: ['confirmPassword'],
            error: t('passwordsDoNotMatch'),
        });

export type ResetPasswordFormValues = z.infer<
    ReturnType<typeof createResetPasswordFormSchema>
>;
export type ResetPasswordPayload = z.infer<
    ReturnType<typeof createResetPasswordSchema>
>;
