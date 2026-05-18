import { z } from 'zod';

export const registerSchema = z
    .object({
        firstName: z.string().trim().min(1, 'Podaj imię'),
        lastName: z.string().trim().min(1, 'Podaj nazwisko'),

        birthDate: z
            .string()
            .trim()
            .min(1, 'Podaj datę urodzenia')
            .regex(/^\d{4}-\d{2}-\d{2}$/, 'Podaj poprawną datę urodzenia'),

        email: z.string().trim().email('Podaj poprawny adres email'),

        phone: z
            .string()
            .trim()
            .min(1, 'Podaj numer telefonu')
            .regex(/^\+?[0-9\s-]{7,}$/, 'Podaj poprawny numer telefonu'),

        password: z.string().min(10, 'Hasło musi mieć minimum 10 znaków'),
        confirmPassword: z.string().min(10, 'Hasło musi mieć minimum 10 znaków'),

        confirmData: z
            .boolean()
            .refine((v) => v === true, 'Musisz potwierdzić poprawność danych'),

        acceptTerms: z
            .boolean()
            .refine((v) => v === true, 'Musisz zaakceptować regulamin'),

        acceptPrivacy: z
            .boolean()
            .refine(
                (v) => v === true,
                'Musisz zaakceptować politykę prywatności',
            ),
    })
    .refine((data) => data.password === data.confirmPassword, {
        path: ['confirmPassword'],
        message: 'Hasła nie są zgodne',
    });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export type RegisterApiPayload = Pick<
    RegisterFormValues,
    'firstName' | 'lastName' | 'email' | 'password'
>;
