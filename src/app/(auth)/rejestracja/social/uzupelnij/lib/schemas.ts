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

type Translate = (key: string) => string;

export const createSocialOnboardingSchema = (t: Translate) =>
    z.object({
        firstName: z
            .string()
            .trim()
            .min(1, { error: t('firstNameRequired') }),
        lastName: z
            .string()
            .trim()
            .min(1, { error: t('lastNameRequired') }),
        birthDate: z
            .string()
            .trim()
            .min(1, { error: t('birthDateRequired') })
            .regex(/^\d{4}-\d{2}-\d{2}$/, {
                error: t('invalidBirthDate'),
            })
            .refine(isBirthDateWithinRange, {
                error: t('invalidBirthDate'),
            }),
        email: z
            .string()
            .trim()
            .pipe(z.email({ error: t('invalidEmail') })),
        phone: z
            .string()
            .trim()
            .min(1, { error: t('phoneRequired') })
            .regex(/^\+?[0-9\s-]{7,}$/, {
                error: t('invalidPhone'),
            }),
        confirmData: z.boolean().refine((v) => v === true, {
            error: t('confirmDataRequired'),
        }),
        acceptTerms: z.boolean().refine((v) => v === true, {
            error: t('acceptTermsRequired'),
        }),
        acceptPrivacy: z.boolean().refine((v) => v === true, {
            error: t('acceptPrivacyRequired'),
        }),
    });

export type SocialOnboardingPreview = z.infer<
    typeof socialOnboardingPreviewSchema
>;
export type SocialOnboardingFormValues = z.infer<
    ReturnType<typeof createSocialOnboardingSchema>
>;
export type SocialOnboardingApiPayload = Omit<
    SocialOnboardingFormValues,
    'email'
> & {
    token: string;
};
