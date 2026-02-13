import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

export const loginSessionSchema = z.object({
    id: z.number().int().positive(),
    device: z.string().min(1),
    location: z.string().min(1),
    date: dateTimeSchema,
    current: z.boolean().default(false),
});

export const profileSecuritySchema = z.object({
    loginHistory: z.array(loginSessionSchema).default([]),
});

export const changePasswordSchema = z
    .object({
        currentPassword: z.string().min(1, 'Wpisz obecne hasło'),
        newPassword: z.string().min(8, 'Hasło musi mieć minimum 8 znaków'),
        confirmPassword: z.string().min(1, 'Potwierdź hasło'),
    })
    .refine((v) => v.newPassword === v.confirmPassword, {
        message: 'Hasła nie są identyczne',
        path: ['confirmPassword'],
    });

export type LoginSession = z.infer<typeof loginSessionSchema>;
export type ProfileSecurityData = z.infer<typeof profileSecuritySchema>;

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
