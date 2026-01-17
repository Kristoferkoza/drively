import { z } from 'zod';

import { userTypeSchema } from '@/lib/profile/schemas';

export const roleSchema = userTypeSchema.extract(['student', 'instructor']);

export const schoolCodeSchema = z.object({
    code: z
        .string()
        .trim()
        .length(10, 'Kod szkoły musi mieć dokładnie 10 znaków')
        .regex(/^[A-Z0-9]+$/, 'Kod szkoły może zawierać tylko A-Z i cyfry')
        .transform((v) => v.toUpperCase()),
    name: z.string().min(1),
    status: z.enum(['valid', 'pending']),
});

const baseSchema = z.object({
    role: roleSchema.nullable(),

    firstName: z.string().trim().min(1, 'Podaj imię'),
    lastName: z.string().trim().min(1, 'Podaj nazwisko'),
    birthDate: z.string().min(1, 'Podaj datę urodzenia'),
    email: z.email('Podaj poprawny adres email').trim(),
    phone: z
        .string()
        .trim()
        .min(1, 'Podaj numer telefonu')
        .regex(/^\+?[0-9\s-]{7,}$/, 'Podaj poprawny numer telefonu'),

    password: z.string().min(8, 'Hasło musi mieć minimum 8 znaków'),
    confirmPassword: z.string().min(8, 'Hasło musi mieć minimum 8 znaków'),

    categories: z.array(z.string()),
    schoolCodes: z.array(schoolCodeSchema),

    confirmData: z.boolean(),
    acceptTerms: z.boolean(),
});

export const registerSchema = baseSchema.superRefine((data, ctx) => {
    if (!data.role) {
        ctx.addIssue({
            code: 'custom',
            path: ['role'],
            message: 'Wybierz rolę',
        });
    }

    if (data.password !== data.confirmPassword) {
        ctx.addIssue({
            code: 'custom',
            path: ['confirmPassword'],
            message: 'Hasła nie są zgodne',
        });
    }

    if (data.role === 'instructor') {
        if (data.categories.length === 0) {
            ctx.addIssue({
                code: 'custom',
                path: ['categories'],
                message: 'Wybierz przynajmniej jedną kategorię',
            });
        }
        if (data.schoolCodes.length === 0) {
            ctx.addIssue({
                code: 'custom',
                path: ['schoolCodes'],
                message: 'Dodaj przynajmniej jedną szkołę',
            });
        }
        const codes = data.schoolCodes.map((s) => s.code);
        if (new Set(codes).size !== codes.length) {
            ctx.addIssue({
                code: 'custom',
                path: ['schoolCodes'],
                message: 'Ta sama szkoła została dodana więcej niż raz',
            });
        }
    }

    if (!data.confirmData) {
        ctx.addIssue({
            code: 'custom',
            path: ['confirmData'],
            message: 'Musisz potwierdzić poprawność danych',
        });
    }
    if (!data.acceptTerms) {
        ctx.addIssue({
            code: 'custom',
            path: ['acceptTerms'],
            message: 'Musisz zaakceptować regulamin',
        });
    }
});

export type RegisterFormValues = z.infer<typeof registerSchema>;
export type RegisterRole = z.infer<typeof roleSchema>;
