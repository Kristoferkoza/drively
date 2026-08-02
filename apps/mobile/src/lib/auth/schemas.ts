import { z } from 'zod';

export const loginSchema = z.object({
    email: z
        .string()
        .min(1, 'Podaj adres e-mail')
        .email('Nieprawidłowy adres e-mail'),
    password: z.string().min(1, 'Podaj hasło'),
});

export type LoginValues = z.infer<typeof loginSchema>;

/**
 * Signing up from the phone (L26-MOB-A01).
 *
 * The same fields and the same rules as the web form, because they describe one
 * account and the backend validates them once. Two places where the phone is
 * deliberately different: the date arrives as `RRRR-MM-DD` typed by hand, since
 * a native picker is a separate decision, and the wording of every message is
 * short enough to fit under a field on a small screen.
 */
const BIRTH_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Old enough to start a course on the earliest category, minus the three months
// the law lets a learner begin before their birthday. Anything below this is a
// typo, not a candidate.
const MIN_AGE_YEARS = 13;
const MAX_AGE_YEARS = 120;

export const registerSchema = z
    .object({
        firstName: z.string().trim().min(1, 'Podaj imię'),
        lastName: z.string().trim().min(1, 'Podaj nazwisko'),
        birthDate: z
            .string()
            .trim()
            .min(1, 'Podaj datę urodzenia')
            .regex(BIRTH_DATE_PATTERN, 'Użyj formatu RRRR-MM-DD')
            .superRefine((value, ctx) => {
                if (!BIRTH_DATE_PATTERN.test(value)) return;

                const parsed = new Date(`${value}T00:00:00Z`);
                if (Number.isNaN(parsed.getTime())) {
                    ctx.addIssue({
                        code: 'custom',
                        message: 'Taka data nie istnieje',
                    });
                    return;
                }

                const now = new Date();
                const years =
                    (now.getTime() - parsed.getTime()) /
                    (365.25 * 24 * 60 * 60 * 1000);

                if (years < 0) {
                    ctx.addIssue({
                        code: 'custom',
                        message: 'Data urodzenia nie może być z przyszłości',
                    });
                    return;
                }
                if (years < MIN_AGE_YEARS) {
                    ctx.addIssue({
                        code: 'custom',
                        message: 'Na kurs jest jeszcze za wcześnie',
                    });
                    return;
                }
                if (years > MAX_AGE_YEARS) {
                    ctx.addIssue({
                        code: 'custom',
                        message: 'Sprawdź datę urodzenia',
                    });
                }
            }),
        email: z
            .string()
            .trim()
            .min(1, 'Podaj adres e-mail')
            .email('Nieprawidłowy adres e-mail'),
        phone: z
            .string()
            .trim()
            .min(1, 'Podaj numer telefonu')
            .regex(/^\+?[0-9\s-]{7,}$/, 'Podaj poprawny numer telefonu'),
        password: z.string().min(10, 'Hasło musi mieć minimum 10 znaków'),
        confirmPassword: z
            .string()
            .min(10, 'Hasło musi mieć minimum 10 znaków'),
        confirmData: z
            .boolean()
            .refine((value) => value, 'Potwierdź poprawność danych'),
        acceptTerms: z
            .boolean()
            .refine((value) => value, 'Zaakceptuj regulamin'),
        acceptPrivacy: z
            .boolean()
            .refine((value) => value, 'Zaakceptuj politykę prywatności'),
    })
    .refine((values) => values.password === values.confirmPassword, {
        path: ['confirmPassword'],
        message: 'Hasła nie są zgodne',
    });

export type RegisterValues = z.infer<typeof registerSchema>;

/** Asking for a reset link: one field, and it is the one the link goes to. */
export const passwordResetRequestSchema = z.object({
    email: z
        .string()
        .min(1, 'Podaj adres e-mail')
        .email('Nieprawidłowy adres e-mail'),
});

export type PasswordResetRequestValues = z.infer<
    typeof passwordResetRequestSchema
>;

/**
 * Setting the new password from a link (L26-MOB-A02).
 *
 * The length rule is repeated from the register form on purpose: it is the same
 * rule about the same account, and a person who reads "minimum 10 znaków" while
 * signing up should not discover a different number while recovering.
 */
export const passwordResetConfirmSchema = z
    .object({
        newPassword: z.string().min(10, 'Hasło musi mieć minimum 10 znaków'),
        confirmPassword: z
            .string()
            .min(10, 'Hasło musi mieć minimum 10 znaków'),
    })
    .refine((values) => values.newPassword === values.confirmPassword, {
        path: ['confirmPassword'],
        message: 'Hasła nie są zgodne',
    });

export type PasswordResetConfirmValues = z.infer<
    typeof passwordResetConfirmSchema
>;
