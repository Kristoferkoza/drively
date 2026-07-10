import { z } from 'zod';

export const loginSchema = z.object({
    email: z
        .string()
        .min(1, 'Podaj adres e-mail')
        .email('Nieprawidlowy adres e-mail'),
    password: z.string().min(1, 'Podaj haslo'),
});

export type LoginValues = z.infer<typeof loginSchema>;
