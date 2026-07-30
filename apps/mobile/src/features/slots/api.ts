import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';

/**
 * One slot the backend proposes for a day. It does not exist yet - the preview
 * is a suggestion, and nothing is written until the instructor commits.
 */
const proposedSlotSchema = z.object({
    startTime: z.string(), // 'HH:MM'
    endTime: z.string(),
    durationMinutes: z.number().int(),
});

const warningSchema = z.object({
    code: z.string(),
    message: z.string(),
});

const daySchema = z.object({
    date: z.string(), // 'YYYY-MM-DD'
    slots: z.array(proposedSlotSchema),
    // The backend explains an empty day rather than returning nothing: no
    // availability, fully blocked, already past, or a remainder too short for
    // one slot. The client repeats that sentence instead of guessing.
    diagnostics: z.object({
        message: z.string().default(''),
        warnings: z.array(warningSchema).default([]),
    }),
});

const previewSchema = z.object({
    preferredDurationMinutes: z.number().int(),
    existingSlotUuidsToDelete: z.array(z.string()).default([]),
    days: z.array(daySchema),
});

export type ProposedSlot = z.infer<typeof proposedSlotSchema>;
export type ProposedDay = z.infer<typeof daySchema>;
export type SlotPreview = z.infer<typeof previewSchema>;

const base = (schoolUuid: string) =>
    `/api/v1/schools/memberships/${schoolUuid}/calendar/bookable-slots/`;

export function previewSlots(
    schoolUuid: string,
    params: {
        dateFrom: string;
        dateTo: string;
        preferredDurationMinutes: number;
        replaceExistingFreeSlots: boolean;
    },
): Promise<SlotPreview> {
    return fetchValidated(
        previewSchema,
        `${base(schoolUuid)}generate-preview/`,
        {
            method: 'POST',
            body: params,
        },
    );
}

export type SlotToCommit = {
    date: string;
    startTime: string;
    endTime: string;
    durationMinutes: number;
};

/**
 * Writes the chosen slots.
 *
 * `existingSlotUuidsToDelete` comes straight back from the preview: the client
 * never decides which free slots get replaced, because that answer depends on
 * availability and bookings it does not hold.
 */
export function commitSlots(
    schoolUuid: string,
    slots: SlotToCommit[],
    existingSlotUuidsToDelete: string[],
): Promise<unknown> {
    return apiFetch(`${base(schoolUuid)}generate-commit/`, {
        method: 'POST',
        body: { slots, existingSlotUuidsToDelete },
    });
}
