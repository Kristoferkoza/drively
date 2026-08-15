import { z } from 'zod';

import { getBirthDateValidationError } from '@/lib/birth-date';

const socialProviderSchema = z.enum(['google', 'facebook']);
const socialLockedFieldSchema = z.enum(['email', 'firstName', 'lastName']);

export const socialOnboardingPreviewSchema = z.object({
    provider: socialProviderSchema,
    email: z.email(),
    firstName: z.string(),
    lastName: z.string(),
    avatarUrl: z.string(),
    lockedFields: z.array(socialLockedFieldSchema),
});

export const socialOnboardingSchema = z.object({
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
        .min(1, { error: 'Podaj adres e-mail' })
        .pipe(z.email({ error: 'Podaj poprawny adres e-mail' })),
    phone: z
        .string()
        .trim()
        .min(1, { error: 'Podaj numer telefonu' })
        .regex(/^\+?[0-9\s-]{7,}$/, {
            error: 'Podaj poprawny numer telefonu',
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
});

export type SocialOnboardingPreview = z.infer<
    typeof socialOnboardingPreviewSchema
>;
export type SocialOnboardingFormValues = z.infer<typeof socialOnboardingSchema>;
export type SocialOnboardingApiPayload = Omit<
    SocialOnboardingFormValues,
    'email'
> & {
    token: string;
};
