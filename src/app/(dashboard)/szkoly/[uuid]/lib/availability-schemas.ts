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

export type AvailabilityWeeklyFormInput = z.input<
    typeof availabilityWeeklyFormSchema
>;
export type AvailabilityWeeklyFormData = z.output<
    typeof availabilityWeeklyFormSchema
>;
