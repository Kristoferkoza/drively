import { z } from 'zod';

import { registrationSharedFieldsSchema } from '@/lib/auth/registration-fields';

const registerFields = registrationSharedFieldsSchema.extend({
    // min(1) before min(10): an empty box is missing, not too short, and the
    // wizard shows the first message a field produces.
    password: z
        .string()
        .min(1, { error: 'Podaj hasło' })
        .min(10, { error: 'Hasło musi mieć minimum 10 znaków' }),
    confirmPassword: z
        .string()
        .min(1, { error: 'Powtórz hasło' })
        .min(10, { error: 'Hasło musi mieć minimum 10 znaków' }),
});

const passwordsMatch = (data: { password: string; confirmPassword: string }) =>
    data.password === data.confirmPassword;

const passwordsMatchError = {
    path: ['confirmPassword' as const],
    error: 'Hasła nie są zgodne',
};

export const registerSchema = registerFields.refine(
    passwordsMatch,
    passwordsMatchError,
);

/**
 * One schema per wizard step, so moving on validates only what the step asked
 * for. Validating the whole form to leave step one used to hand the later
 * steps their "required" errors before the reader had seen the questions.
 */
export const stepSchemas = {
    personal: registerFields.pick({
        firstName: true,
        lastName: true,
        birthDate: true,
        phone: true,
    }),
    credentials: registerFields
        .pick({ email: true, password: true, confirmPassword: true })
        .refine(passwordsMatch, passwordsMatchError),
    confirm: registerFields.pick({
        confirmData: true,
        acceptTerms: true,
        acceptPrivacy: true,
    }),
};

export type RegisterFormValues = z.infer<typeof registerSchema>;

export type RegisterApiPayload = Omit<RegisterFormValues, 'confirmPassword'>;
