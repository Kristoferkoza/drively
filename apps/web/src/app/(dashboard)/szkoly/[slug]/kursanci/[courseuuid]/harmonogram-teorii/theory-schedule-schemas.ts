import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

// The course's theory schedule as a document. Art. 27 ust. 1 pkt 2a
// asks for the date, the place and the start/end hours of each class.
const theoryScheduleEntrySchema = z.object({
    sessionUuid: z.string(),
    topic: z.string(),
    location: z.string(),
    startsAt: dateTimeSchema,
    endsAt: dateTimeSchema,
    durationMinutes: z.number(),
    status: z.string(),
});

const theoryScheduleSchema = z.object({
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
        // Empty when the attendance register is the source.
        theorySourceLabel: z.string(),
    }),
});

export const rawTheoryScheduleSchema = createRawSchema(theoryScheduleSchema);

export type TheorySchedule = z.infer<typeof theoryScheduleSchema>;
