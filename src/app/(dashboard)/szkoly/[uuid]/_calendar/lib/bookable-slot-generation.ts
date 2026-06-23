import { z } from 'zod';

import {
    isTimeHHmm,
    normalizeTimeHHmmInput,
    timeToMinutes,
} from '@/lib/time/utils';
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

export interface BookableSlotDraftValidationIssue {
    slotId?: string;
    message: string;
}

export interface BookableSlotDraftValidationResult {
    isValid: boolean;
    issues: BookableSlotDraftValidationIssue[];
}

interface NormalizedDraftSlot {
    id: string;
    label: string;
    date: string;
    startTime: string;
    endTime: string;
    startMinutes: number;
    endMinutes: number;
}

const dateSchema = z.iso.date();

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

const getDraftSlotLabel = (slot: BookableSlotDraft) =>
    getBookableSlotGenerationSlotLabel(slot);

const getNormalizedTime = (value: string) => normalizeTimeHHmmInput(value);

const validateSingleDraftSlot = (
    slot: BookableSlotDraft,
    issues: BookableSlotDraftValidationIssue[],
): NormalizedDraftSlot | null => {
    const label = getDraftSlotLabel(slot);
    const startTime = getNormalizedTime(slot.startTime);
    const endTime = getNormalizedTime(slot.endTime);
    const parsedDuration = Number(slot.durationMinutes);
    let hasError = false;

    if (!dateSchema.safeParse(slot.date).success) {
        issues.push({
            slotId: slot.id,
            message: `Slot ${label} ma niepoprawną datę.`,
        });
        hasError = true;
    }

    if (!isTimeHHmm(startTime) || !isTimeHHmm(endTime)) {
        issues.push({
            slotId: slot.id,
            message: `Slot ${label} ma niepoprawny format godzin.`,
        });
        hasError = true;
    }

    if (
        !generatedBookableSlotDurationSchema.safeParse(parsedDuration).success
    ) {
        issues.push({
            slotId: slot.id,
            message: `Slot ${label} musi mieć długość 60, 90 albo 120 minut.`,
        });
        hasError = true;
    }

    if (hasError) return null;

    const startMinutes = timeToMinutes(startTime);
    const endMinutes = timeToMinutes(endTime);

    if (startMinutes >= endMinutes) {
        issues.push({
            slotId: slot.id,
            message: `Slot ${label} musi kończyć się po godzinie rozpoczęcia.`,
        });
        return null;
    }

    const rangeDuration = endMinutes - startMinutes;
    if (rangeDuration !== parsedDuration) {
        issues.push({
            slotId: slot.id,
            message: `Slot ${label} trwa ${rangeDuration} min, ale wybrana długość to ${parsedDuration} min.`,
        });
        hasError = true;
    }

    if (hasError) return null;

    return {
        id: slot.id,
        label,
        date: slot.date,
        startTime,
        endTime,
        startMinutes,
        endMinutes,
    };
};

const validateDraftSlotOverlaps = (
    slots: readonly NormalizedDraftSlot[],
    issues: BookableSlotDraftValidationIssue[],
) => {
    const slotsByDate = new Map<string, NormalizedDraftSlot[]>();

    slots.forEach((slot) => {
        slotsByDate.set(slot.date, [
            ...(slotsByDate.get(slot.date) ?? []),
            slot,
        ]);
    });

    slotsByDate.forEach((dateSlots) => {
        const [first, ...rest] = [...dateSlots].sort(
            (a, b) => a.startMinutes - b.startMinutes,
        );
        if (!first) return;

        let previous = first;
        for (const current of rest) {
            if (previous.endMinutes > current.startMinutes) {
                issues.push({
                    slotId: current.id,
                    message: `Slot ${current.label} nachodzi na slot ${previous.label}.`,
                });
            }
            if (current.endMinutes > previous.endMinutes) {
                previous = current;
            }
        }
    });
};

export const validateBookableSlotDrafts = (
    slots: readonly BookableSlotDraft[],
): BookableSlotDraftValidationResult => {
    const issues: BookableSlotDraftValidationIssue[] = [];

    if (slots.length === 0) {
        return {
            isValid: false,
            issues: [
                { message: 'Dodaj przynajmniej jeden slot do zapisania.' },
            ],
        };
    }

    const normalizedSlots: NormalizedDraftSlot[] = [];
    slots.forEach((slot) => {
        const normalizedSlot = validateSingleDraftSlot(slot, issues);
        if (normalizedSlot) normalizedSlots.push(normalizedSlot);
    });

    validateDraftSlotOverlaps(normalizedSlots, issues);

    return {
        isValid: issues.length === 0,
        issues,
    };
};
