import { z } from 'zod';

import { getBirthDateValidationError } from '@/lib/birth-date';

export const registerSchema = z
    .object({
        firstName: z.string().trim().min(1, { error: 'Podaj imię' }),
        lastName: z.string().trim().min(1, { error: 'Podaj nazwisko' }),

        birthDate: z
            .string()
            .trim()
            .min(1, { error: 'Podaj datę urodzenia' })
            .superRefine((value, ctx) => {
                if (value.length === 0) return;

                const error = getBirthDateValidationError(value);
                if (!error) return;

                ctx.addIssue({
                    code: 'custom',
                    message: error,
                });
            }),

        email: z
            .string()
            .trim()
            .pipe(z.email({ error: 'Podaj poprawny adres email' })),

        phone: z
            .string()
            .trim()
            .min(1, { error: 'Podaj numer telefonu' })
            .regex(/^\+?[0-9\s-]{7,}$/, {
                error: 'Podaj poprawny numer telefonu',
            }),

        password: z.string().min(10, {
            error: 'Hasło musi mieć minimum 10 znaków',
        }),
        confirmPassword: z.string().min(10, {
            error: 'Hasło musi mieć minimum 10 znaków',
        }),

        confirmData: z.boolean().refine((v) => v === true, {
            error: 'Musisz potwierdzić poprawność danych',
        }),

        acceptTerms: z.boolean().refine((v) => v === true, {
            error: 'Musisz zaakceptować regulamin',
        }),

        acceptPrivacy: z.boolean().refine((v) => v === true, {
            error: 'Musisz zaakceptować politykę prywatności',
        }),
    })
    .refine((data) => data.password === data.confirmPassword, {
        path: ['confirmPassword'],
        error: 'Hasła nie są zgodne',
    });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export type RegisterApiPayload = Omit<RegisterFormValues, 'confirmPassword'>;
