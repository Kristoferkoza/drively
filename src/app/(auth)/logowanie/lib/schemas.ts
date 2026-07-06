import { z } from 'zod';

export const loginSchema = z.object({
    email: z
        .string()
        .trim()
        .pipe(z.email({ error: 'Niepoprawna forma adresu e-mail' })),
    password: z
        .string()
        .min(10, { error: 'Hasło powinno zawierać minimum 10 znaków' }),
});
