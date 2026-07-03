import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';
import type { FormState } from '@/types/formState';

import {
    driverZoneJobContractTypeSchema,
    driverZoneJobExperienceLevelSchema,
    driverZoneJobOfferTypeSchema,
    driverZoneJobWorkModeSchema,
} from './enums';

export const driverZoneJobAlertSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    city: z.string(),
    licenseCategory: z.string(),
    jobOfferType: z.union([driverZoneJobOfferTypeSchema, z.literal('')]),
    jobContractType: z.union([driverZoneJobContractTypeSchema, z.literal('')]),
    jobWorkMode: z.union([driverZoneJobWorkModeSchema, z.literal('')]),
    jobExperienceLevel: z.union([
        driverZoneJobExperienceLevelSchema,
        z.literal(''),
    ]),
    isActive: z.boolean(),
    lastNotifiedAt: dateTimeSchema.nullable(),
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
});

export const driverZoneJobAlertsResponseSchema = z.object({
    items: z.array(driverZoneJobAlertSchema),
});

export const jobAlertFormSchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(1, 'Podaj nazwę alertu.')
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
        jobOfferType: z
            .union([driverZoneJobOfferTypeSchema, z.literal('')])
            .default(''),
        jobContractType: z
            .union([driverZoneJobContractTypeSchema, z.literal('')])
            .default(''),
        jobWorkMode: z
            .union([driverZoneJobWorkModeSchema, z.literal('')])
            .default(''),
        jobExperienceLevel: z
            .union([driverZoneJobExperienceLevelSchema, z.literal('')])
            .default(''),
    })
    .refine(
        (value) =>
            Boolean(
                value.city ||
                value.licenseCategory ||
                value.jobOfferType ||
                value.jobContractType ||
                value.jobWorkMode ||
                value.jobExperienceLevel,
            ),
        {
            message: 'Wybierz co najmniej jeden warunek alertu ofert pracy.',
            path: ['city'],
        },
    );

export type DriverZoneJobAlert = z.infer<typeof driverZoneJobAlertSchema>;
export type DriverZoneJobAlertsResponse = z.infer<
    typeof driverZoneJobAlertsResponseSchema
>;
export type JobAlertFormData = z.infer<typeof jobAlertFormSchema>;
export type JobAlertFormField = keyof JobAlertFormData;

export interface JobAlertFormState extends FormState {
    fieldErrors?: Partial<Record<JobAlertFormField, string>>;
}
