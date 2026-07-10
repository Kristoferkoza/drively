import { z } from 'zod';

export const loginSchema = z.object({
    email: z
        .string()
        .min(1, 'Podaj adres e-mail')
        .email('Nieprawidłowy adres e-mail'),
    password: z.string().min(1, 'Podaj hasło'),
});

export type LoginValues = z.infer<typeof loginSchema>;
