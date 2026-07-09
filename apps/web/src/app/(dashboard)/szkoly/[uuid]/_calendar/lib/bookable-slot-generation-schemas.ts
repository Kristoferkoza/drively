import { z } from 'zod';

import { timeHHmmSchema } from '@/lib/time/schemas';

export const BOOKABLE_SLOT_GENERATION_DEFAULT_DURATION = 90;

export const generatedBookableSlotDurationSchema = z.union([
    z.literal(60),
    z.literal(90),
    z.literal(120),
]);

export const rawGeneratedBookableSlotSchema = z.object({
    startTime: timeHHmmSchema,
    endTime: timeHHmmSchema,
    durationMinutes: generatedBookableSlotDurationSchema,
});

export const rawBookableSlotGenerationRangeSchema = z.object({
    startTime: timeHHmmSchema,
    endTime: timeHHmmSchema,
    durationMinutes: z.number().int().positive(),
});

export const rawBookableSlotGenerationBlockedRangeSchema =
    rawBookableSlotGenerationRangeSchema.extend({
        source: z.enum([
            'instructor_unavailability',
            'scheduled_lesson',
            'existing_bookable_slot',
        ]),
        sourceLabel: z.string(),
        label: z.string(),
        description: z.string(),
    });

export const rawBookableSlotGenerationReplacementRangeSchema =
    rawBookableSlotGenerationRangeSchema.extend({
        uuid: z.uuid(),
        label: z.string(),
        description: z.string(),
    });

export const rawBookableSlotGenerationWarningSchema = z.object({
    code: z.enum([
        'no_availability',
        'fully_blocked',
        'past_day',
        'too_short_remaining_range',
    ]),
    message: z.string(),
});

export const rawBookableSlotGenerationDiagnosticsSchema = z.object({
    message: z.string(),
    warnings: z.array(rawBookableSlotGenerationWarningSchema),
    availabilityRanges: z.array(rawBookableSlotGenerationRangeSchema),
    remainingRanges: z.array(rawBookableSlotGenerationRangeSchema),
    replacementRanges: z.array(rawBookableSlotGenerationReplacementRangeSchema),
    blockedRanges: z.array(rawBookableSlotGenerationBlockedRangeSchema),
});

export const rawGeneratedBookableSlotDaySchema = z.object({
    date: z.iso.date(),
    weekday: z.number().int().min(0).max(6),
    slots: z.array(rawGeneratedBookableSlotSchema),
    diagnostics: rawBookableSlotGenerationDiagnosticsSchema,
});

export const rawBookableSlotGenerationPreviewSchema = z.object({
    instructorUuid: z.uuid(),
    dateFrom: z.iso.date(),
    dateTo: z.iso.date(),
    preferredDurationMinutes: generatedBookableSlotDurationSchema,
    replaceExistingFreeSlots: z.boolean(),
    existingSlotUuidsToDelete: z.array(z.uuid()),
    days: z.array(rawGeneratedBookableSlotDaySchema),
});

export const rawGeneratedBookableSlotCommitResponseSchema = z.object({
    instructorUuid: z.uuid(),
    createdCount: z.number().int().nonnegative(),
    deletedCount: z.number().int().nonnegative(),
});

export type GeneratedBookableSlotDuration = z.infer<
    typeof generatedBookableSlotDurationSchema
>;
export type GeneratedBookableSlot = z.infer<
    typeof rawGeneratedBookableSlotSchema
>;
export type BookableSlotGenerationRange = z.infer<
    typeof rawBookableSlotGenerationRangeSchema
>;
export type BookableSlotGenerationBlockedRange = z.infer<
    typeof rawBookableSlotGenerationBlockedRangeSchema
>;
export type BookableSlotGenerationReplacementRange = z.infer<
    typeof rawBookableSlotGenerationReplacementRangeSchema
>;
export type BookableSlotGenerationWarning = z.infer<
    typeof rawBookableSlotGenerationWarningSchema
>;
export type BookableSlotGenerationWarningCode =
    BookableSlotGenerationWarning['code'];
export type BookableSlotGenerationBlockedRangeSource =
    BookableSlotGenerationBlockedRange['source'];

export interface BookableSlotGenerationBlockedRangeGroup {
    source: BookableSlotGenerationBlockedRangeSource;
    sourceLabel: string;
    ranges: BookableSlotGenerationBlockedRange[];
}
export type BookableSlotGenerationDiagnostics = z.infer<
    typeof rawBookableSlotGenerationDiagnosticsSchema
>;
export type GeneratedBookableSlotDay = z.infer<
    typeof rawGeneratedBookableSlotDaySchema
>;
export type BookableSlotGenerationPreview = z.infer<
    typeof rawBookableSlotGenerationPreviewSchema
>;
export type GeneratedBookableSlotCommitResponse = z.infer<
    typeof rawGeneratedBookableSlotCommitResponseSchema
>;

export const isGeneratedBookableSlotDuration = (
    value: unknown,
): value is GeneratedBookableSlotDuration =>
    generatedBookableSlotDurationSchema.safeParse(value).success;
