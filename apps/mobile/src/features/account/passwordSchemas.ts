import { z } from 'zod';

import { MIN_PASSWORD_LENGTH } from '@/lib/auth/schemas';

export const changePasswordSchema = z
    .object({
        currentPassword: z.string().min(1, 'Podaj obecne hasło'),
        newPassword: z
            .string()
            .min(
                MIN_PASSWORD_LENGTH,
                `Nowe hasło musi mieć co najmniej ${MIN_PASSWORD_LENGTH} znaków`,
            ),
        confirmPassword: z.string().min(1, 'Powtórz nowe hasło'),
    })
    .refine((values) => values.newPassword === values.confirmPassword, {
        path: ['confirmPassword'],
        message: 'Nowe hasła nie są identyczne',
    })
    .refine((values) => values.newPassword !== values.currentPassword, {
        path: ['newPassword'],
        message: 'Nowe hasło musi różnić się od obecnego',
    });

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
