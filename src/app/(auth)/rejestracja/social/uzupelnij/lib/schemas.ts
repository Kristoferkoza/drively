import { z } from 'zod';

import { isBirthDateWithinRange } from '@/lib/birth-date';

export const socialProviderSchema = z.enum(['google', 'facebook']);
export const socialLockedFieldSchema = z.enum([
    'email',
    'firstName',
    'lastName',
]);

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
        .regex(/^\d{4}-\d{2}-\d{2}$/, {
            error: 'Podaj poprawną datę urodzenia',
        })
        .refine(isBirthDateWithinRange, {
            error: 'Podaj poprawną datę urodzenia',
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
