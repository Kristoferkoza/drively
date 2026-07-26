import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

// L26-TEO-03: the course's theory schedule as a document. Art. 27 ust. 1 pkt 2a
// asks for the date, the place and the start/end hours of each class.
export const theoryScheduleEntrySchema = z.object({
    sessionUuid: z.string(),
    topic: z.string(),
    location: z.string(),
    startsAt: dateTimeSchema,
    endsAt: dateTimeSchema,
    durationMinutes: z.number(),
    status: z.string(),
});

export const theoryScheduleSchema = z.object({
    studentName: z.string(),
    category: z.string(),
    courseLabel: z.string(),
    schoolName: z.string(),
    startedAt: z.string().nullable(),
    templateVersion: z.string(),
    entries: z.array(theoryScheduleEntrySchema),
    summary: z.object({
        totalCount: z.number(),
        presentCount: z.number(),
        attendancePercent: z.number(),
        totalMinutes: z.number(),
    }),
});

export const rawTheoryScheduleSchema = createRawSchema(theoryScheduleSchema);

export type TheorySchedule = z.infer<typeof theoryScheduleSchema>;

export const THEORY_SCHEDULE_STATUS_LABELS: Record<string, string> = {
    PRESENT: 'Obecny',
    ABSENT: 'Nieobecny',
    EXCUSED: 'Usprawiedliwiony',
};
