import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';

const slotSchema = z.object({
    bookableSlotUuid: z.string(),
    startTime: z.string(), // 'HH:MM'
    endTime: z.string(),
    vehicleName: z.string(),
});

const slotDaySchema = z.object({
    date: z.string(), // 'YYYY-MM-DD'
    slots: z.array(slotSchema),
});

// GET .../my-courses/{uuid}/lessons/available-slots/
//
// `days` comes back EMPTY - not an error - when the requested duration exceeds
// the hours the learner still has. That is why bookablePracticeUnits and
// durationPracticeUnits are read here: without them the screen would say "no
// free slots" when the truth is "not enough hours left for a lesson this long".
const slotResponseSchema = z.object({
    durationMinutes: z.number().int(),
    durationPracticeUnits: z.number(),
    bookablePracticeUnits: z.number(),
    days: z.array(slotDaySchema),
});

export type BookableSlot = z.infer<typeof slotSchema>;
export type BookableSlotDay = z.infer<typeof slotDaySchema>;
export type BookableSlots = z.infer<typeof slotResponseSchema>;

export function fetchBookableSlots(
    courseUuid: string,
    params: { dateFrom: string; dateTo: string; durationMinutes: number },
): Promise<BookableSlots> {
    const query = new URLSearchParams({
        dateFrom: params.dateFrom,
        dateTo: params.dateTo,
        durationMinutes: String(params.durationMinutes),
    }).toString();

    return fetchValidated(
        slotResponseSchema,
        `/api/v1/schools/my-courses/${courseUuid}/lessons/available-slots/?${query}`,
    );
}

/**
 * Reserve one slot.
 *
 * The slot uuid is the whole request: the server resolves the instructor,
 * vehicle and times from it under a row lock, so two learners racing for the
 * same slot cannot both win. The client never sends a time of its own - that
 * would be a second opinion about when the lesson is.
 *
 * Answers with the created lesson; the caller only needs to know it worked.
 */
export async function reserveLesson(
    courseUuid: string,
    bookableSlotUuid: string,
    startLocation: string,
): Promise<void> {
    await apiFetch(`/api/v1/schools/my-courses/${courseUuid}/lessons/`, {
        method: 'POST',
        body: { bookableSlotUuid, startLocation },
    });
}
