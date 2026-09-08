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

// `days` comes back EMPTY, not as an error, when the requested duration exceeds
// the hours the learner has left. That is why the practice-unit counts are read
// here: without them the screen says "no free slots" for the wrong reason.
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

// The slot uuid is the whole request: the server resolves the instructor,
// vehicle and times from it under a row lock, so two learners racing for the
// same slot cannot both win. A time sent by the client would be a second
// opinion about when the lesson is.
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
