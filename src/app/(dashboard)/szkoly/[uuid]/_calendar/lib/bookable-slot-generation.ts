import { z } from 'zod';

import { timeHHmmSchema } from '@/lib/time/schemas';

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

export const rawGeneratedBookableSlotDaySchema = z.object({
    date: z.iso.date(),
    weekday: z.number().int().min(0).max(6),
    slots: z.array(rawGeneratedBookableSlotSchema),
});

export const rawBookableSlotGenerationPreviewSchema = z.object({
    instructorUuid: z.uuid(),
    dateFrom: z.iso.date(),
    dateTo: z.iso.date(),
    preferredDurationMinutes: generatedBookableSlotDurationSchema,
    replaceExistingFreeSlots: z.boolean(),
    existingSlotUuidsToHide: z.array(z.uuid()),
    days: z.array(rawGeneratedBookableSlotDaySchema),
});

export const rawGeneratedBookableSlotCommitResponseSchema = z.object({
    instructorUuid: z.uuid(),
    createdCount: z.number().int().nonnegative(),
    hiddenCount: z.number().int().nonnegative(),
});

export type GeneratedBookableSlotDuration = z.infer<
    typeof generatedBookableSlotDurationSchema
>;
export type GeneratedBookableSlot = z.infer<
    typeof rawGeneratedBookableSlotSchema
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

export interface BookableSlotDraft {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
    durationMinutes: string;
}

export const flattenBookableSlotGenerationPreview = (
    preview: BookableSlotGenerationPreview,
): BookableSlotDraft[] => {
    const slots: BookableSlotDraft[] = [];

    preview.days.forEach((day) => {
        day.slots.forEach((slot, slotIndex) => {
            slots.push({
                id: `${day.date}-${slot.startTime}-${slot.endTime}-${slotIndex}`,
                date: day.date,
                startTime: slot.startTime,
                endTime: slot.endTime,
                durationMinutes: String(slot.durationMinutes),
            });
        });
    });

    return slots;
};

export const getBookableSlotGenerationSlotLabel = (
    slot: Pick<BookableSlotDraft, 'date' | 'startTime' | 'endTime'>,
) => `${slot.date}, ${slot.startTime}-${slot.endTime}`;

export const countBookableSlotDraftsByDate = (
    slots: readonly BookableSlotDraft[],
): { date: string; count: number }[] => {
    const counts = new Map<string, number>();

    slots.forEach((slot) => {
        counts.set(slot.date, (counts.get(slot.date) ?? 0) + 1);
    });

    return [...counts.entries()].map(([date, count]) => ({ date, count }));
};
