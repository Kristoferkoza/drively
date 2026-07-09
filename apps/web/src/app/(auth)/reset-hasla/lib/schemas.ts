import { z } from 'zod';

const resetPasswordFields = {
    newPassword: z.string().min(10, {
        error: 'Hasło musi mieć minimum 10 znaków',
    }),
    confirmPassword: z.string().min(10, {
        error: 'Hasło musi mieć minimum 10 znaków',
    }),
};

export const resetPasswordFormSchema = z
    .object(resetPasswordFields)
    .refine((data) => data.newPassword === data.confirmPassword, {
        path: ['confirmPassword'],
        error: 'Hasła nie są zgodne',
    });

export const resetPasswordSchema = z
    .object({
        uid: z.string().min(1),
        token: z.string().min(1),
        ...resetPasswordFields,
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
        path: ['confirmPassword'],
        error: 'Hasła nie są zgodne',
    });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;
export type ResetPasswordPayload = z.infer<typeof resetPasswordSchema>;
