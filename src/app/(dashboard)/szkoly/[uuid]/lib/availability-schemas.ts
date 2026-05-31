import { z } from 'zod';

import { timeHHmmSchema } from '@/lib/time/schemas';
import { timeToMinutes } from '@/lib/time/utils';

const availabilityDayFormSchema = z
    .object({
        enabled: z.boolean().default(false),
        from: timeHHmmSchema,
        to: timeHHmmSchema,
    })
    .strict()
    .superRefine((value, ctx) => {
        if (!value.enabled) return;

        if (timeToMinutes(value.from) >= timeToMinutes(value.to)) {
            ctx.addIssue({
                code: 'custom',
                path: ['to'],
                message:
                    'Godzina końca musi być późniejsza niż godzina początku.',
            });
        }
    });

const availabilityDateExceptionFormSchema = z
    .object({
        uuid: z.string().optional(),
        date: z.string().trim().min(1, { error: 'Wybierz datę wyjątku.' }),
        from: timeHHmmSchema,
        to: timeHHmmSchema,
        isAvailable: z.boolean().default(false),
        note: z.string().trim().max(255).default(''),
    })
    .strict()
    .superRefine((value, ctx) => {
        if (timeToMinutes(value.from) >= timeToMinutes(value.to)) {
            ctx.addIssue({
                code: 'custom',
                path: ['to'],
                message:
                    'Godzina końca musi być późniejsza niż godzina początku.',
            });
        }
    });

export const availabilityWeeklyFormSchema = z.object({
    schoolUuid: z
        .string()
        .trim()
        .min(1, { error: 'Brakuje identyfikatora szkoły.' }),
    MONDAY: availabilityDayFormSchema,
    TUESDAY: availabilityDayFormSchema,
    WEDNESDAY: availabilityDayFormSchema,
    THURSDAY: availabilityDayFormSchema,
    FRIDAY: availabilityDayFormSchema,
    SATURDAY: availabilityDayFormSchema,
    SUNDAY: availabilityDayFormSchema,
});

export const availabilityDateExceptionsFormSchema = z.object({
    schoolUuid: z
        .string()
        .trim()
        .min(1, { error: 'Brakuje identyfikatora szkoły.' }),
    exceptions: z.array(availabilityDateExceptionFormSchema).default([]),
});

export type AvailabilityWeeklyFormInput = z.input<
    typeof availabilityWeeklyFormSchema
>;
export type AvailabilityWeeklyFormData = z.output<
    typeof availabilityWeeklyFormSchema
>;
export type AvailabilityDateExceptionsFormInput = z.input<
    typeof availabilityDateExceptionsFormSchema
>;
export type AvailabilityDateExceptionsFormData = z.output<
    typeof availabilityDateExceptionsFormSchema
>;
