import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';
import type { FormState } from '@/types/formState';

import {
    driverZoneLegalImpactLevelSchema,
    driverZoneLegalUpdateScopeSchema,
} from './enums';

export const driverZoneLegalUpdateSubscriptionSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    city: z.string(),
    licenseCategory: z.string(),
    legalScope: z.union([driverZoneLegalUpdateScopeSchema, z.literal('')]),
    legalImpactLevel: z.union([
        driverZoneLegalImpactLevelSchema,
        z.literal(''),
    ]),
    importantOnly: z.boolean(),
    isActive: z.boolean(),
    lastNotifiedAt: dateTimeSchema.nullable(),
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
});

export const driverZoneLegalUpdateSubscriptionsResponseSchema = z.object({
    items: z.array(driverZoneLegalUpdateSubscriptionSchema),
});

export const legalUpdateSubscriptionFormSchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(1, 'Podaj nazwę powiadomienia.')
            .max(120, 'Nazwa może mieć maksymalnie 120 znaków.'),
        city: z
            .string()
            .trim()
            .max(120, 'Miasto może mieć maksymalnie 120 znaków.')
            .default(''),
        licenseCategory: z
            .string()
            .trim()
            .max(10, 'Kategoria prawa jazdy może mieć maksymalnie 10 znaków.')
            .default(''),
        legalScope: z
            .union([driverZoneLegalUpdateScopeSchema, z.literal('')])
            .default(''),
        legalImpactLevel: z
            .union([driverZoneLegalImpactLevelSchema, z.literal('')])
            .default(''),
        importantOnly: z.boolean().default(false),
    })
    .refine(
        (value) =>
            Boolean(
                value.city ||
                value.licenseCategory ||
                value.legalScope ||
                value.legalImpactLevel ||
                value.importantOnly,
            ),
        {
            message:
                'Wybierz co najmniej jeden warunek powiadomienia o zmianach prawnych.',
            path: ['city'],
        },
    );

export type DriverZoneLegalUpdateSubscription = z.infer<
    typeof driverZoneLegalUpdateSubscriptionSchema
>;
export type DriverZoneLegalUpdateSubscriptionsResponse = z.infer<
    typeof driverZoneLegalUpdateSubscriptionsResponseSchema
>;
export type LegalUpdateSubscriptionFormData = z.infer<
    typeof legalUpdateSubscriptionFormSchema
>;
export type LegalUpdateSubscriptionFormField =
    keyof LegalUpdateSubscriptionFormData;

export interface LegalUpdateSubscriptionFormState extends FormState {
    fieldErrors?: Partial<Record<LegalUpdateSubscriptionFormField, string>>;
}
