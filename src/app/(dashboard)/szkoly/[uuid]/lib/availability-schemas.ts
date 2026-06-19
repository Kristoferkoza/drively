import { z } from 'zod';

import { timeHHmmSchema } from '@/lib/time/schemas';
import {
    hasOverlapsInSortedRanges,
    isTimeHHmm,
    timeToMinutes,
} from '@/lib/time/utils';

const availabilityTimeRangeFormSchema = z
    .object({
        from: z.string().trim(),
        to: z.string().trim(),
    })
    .strict();

const addTimeFormatIssue = (
    ctx: z.RefinementCtx,
    index: number,
    field: 'from' | 'to',
) => {
    ctx.addIssue({
        code: 'custom',
        path: ['ranges', index, field],
        message: 'Podaj godzinę w formacie HH:mm.',
    });
};

const availabilityDayFormSchema = z
    .object({
        enabled: z.boolean().default(false),
        ranges: z.array(availabilityTimeRangeFormSchema).default([]),
    })
    .strict()
    .superRefine((value, ctx) => {
        if (!value.enabled) return;

        if (value.ranges.length === 0) {
            ctx.addIssue({
                code: 'custom',
                path: ['ranges'],
                message: 'Dodaj przynajmniej jeden slot dostępności.',
            });
            return;
        }

        const validRanges: { from: string; to: string }[] = [];

        for (const [index, range] of value.ranges.entries()) {
            const hasValidFrom = isTimeHHmm(range.from);
            const hasValidTo = isTimeHHmm(range.to);

            if (!hasValidFrom) {
                addTimeFormatIssue(ctx, index, 'from');
            }

            if (!hasValidTo) {
                addTimeFormatIssue(ctx, index, 'to');
            }

            if (!hasValidFrom || !hasValidTo) continue;

            if (timeToMinutes(range.from) >= timeToMinutes(range.to)) {
                ctx.addIssue({
                    code: 'custom',
                    path: ['ranges', index, 'to'],
                    message:
                        'Godzina końca musi być późniejsza niż godzina początku.',
                });
                continue;
            }

            validRanges.push(range);
        }

        if (validRanges.length !== value.ranges.length) return;

        const sortedRanges = [...validRanges].sort(
            (first, second) =>
                timeToMinutes(first.from) - timeToMinutes(second.from),
        );

        if (
            hasOverlapsInSortedRanges(
                sortedRanges,
                (range) => range.from,
                (range) => range.to,
            )
        ) {
            ctx.addIssue({
                code: 'custom',
                path: ['ranges'],
                message: 'Sloty dostępności nie mogą na siebie nachodzić.',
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
