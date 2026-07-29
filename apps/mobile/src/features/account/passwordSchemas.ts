import { z } from 'zod';

// The backend runs Django's full password validators and is the authority; the
// client only catches what it can catch without a round trip, so the user is
// not told "too short" by a server that also had to hash it.
//
// The number is the one the backend enforces (`MinimumLengthValidator`,
// `min_length: 10`) and the one the web form uses. A lower client-side floor
// would send a password the server is bound to reject.
export const MIN_PASSWORD_LENGTH = 10;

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
