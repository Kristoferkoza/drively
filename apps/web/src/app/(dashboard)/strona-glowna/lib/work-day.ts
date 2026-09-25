import { z } from 'zod';

import { createRawSchema } from '@/lib/schemas/transforms';

// Every number is about the asker. No server import here on purpose, because
// `server-only` cannot be loaded under the unit runner.
const workDayEntrySchema = z.object({
    schoolUuid: z.uuid(),
    schoolSlug: z.string().min(1),
    schoolName: z.string().min(1),
    lessonsToday: z.number().int().min(0),
    nextLessonAt: z.string().nullable(),
    outstandingDocumentation: z.number().int().min(0),
    overdueDocumentation: z.number().int().min(0),
    activeStudents: z.number().int().min(0),
});

export const rawWorkDaySchema = createRawSchema(z.array(workDayEntrySchema));

export type WorkDayEntry = z.infer<typeof workDayEntrySchema>;

/** A full day of lessons is busy, not overdue: only waiting documentation reorders the screen. */
export const hasOverdueWork = (entries: readonly WorkDayEntry[]): boolean =>
    entries.some((entry) => entry.outstandingDocumentation > 0);
