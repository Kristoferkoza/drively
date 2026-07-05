import { z } from 'zod';

import { isBirthDateWithinRange } from '@/lib/birth-date';

type Translate = (key: string) => string;

export const createRegisterSchema = (t: Translate) =>
    z
        .object({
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

            password: z.string().min(10, {
                error: t('passwordTooShort'),
            }),
            confirmPassword: z.string().min(10, {
                error: t('passwordTooShort'),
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
        })
        .refine((data) => data.password === data.confirmPassword, {
            path: ['confirmPassword'],
            error: t('passwordsDoNotMatch'),
        });

export type RegisterFormValues = z.infer<
    ReturnType<typeof createRegisterSchema>
>;

export type RegisterApiPayload = Omit<RegisterFormValues, 'confirmPassword'>;
