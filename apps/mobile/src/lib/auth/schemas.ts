import { z } from 'zod';

export const loginSchema = z.object({
    email: z
        .string()
        .min(1, 'Podaj adres e-mail')
        .email('Nieprawidłowy adres e-mail'),
    password: z.string().min(1, 'Podaj hasło'),
});

export type LoginValues = z.infer<typeof loginSchema>;

// The same rules the web form applies (`apps/web/src/lib/birth-date.ts`),
// because they describe one account the backend validates once. The phone
// differs in two places: the date is typed as `RRRR-MM-DD` for want of a native
// picker, and the messages are short enough to fit under a field.
const BIRTH_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Only an upper bound, as a guard against a mistyped year. There is no lower
// one on purpose: the youngest learners are real, from the cycling card to
// category AM at 14, and the web form accepts them.
const MAX_AGE_YEARS = 120;

// The floor the backend enforces (Django's `MinimumLengthValidator`) and the one
// the web form uses. A lower client-side floor would send a password the server
// is bound to reject.
export const MIN_PASSWORD_LENGTH = 10;
const PASSWORD_TOO_SHORT = `Hasło musi mieć minimum ${MIN_PASSWORD_LENGTH} znaków`;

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
        password: z.string().min(MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT),
        confirmPassword: z
            .string()
            .min(MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT),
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
        newPassword: z.string().min(MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT),
        confirmPassword: z
            .string()
            .min(MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT),
    })
    .refine((values) => values.newPassword === values.confirmPassword, {
        path: ['confirmPassword'],
        message: 'Hasła nie są zgodne',
    });

export type PasswordResetConfirmValues = z.infer<
    typeof passwordResetConfirmSchema
>;
