import { z } from 'zod';

import { createRawSchema } from '@/lib/schemas/transforms';

/**
 * What one school this person works at looks like today.
 *
 * Every number is about the asker: lessons they teach, documentation waiting on
 * them, students assigned to them. The home screen hides a sub-block whose
 * number is zero, which is what makes an office member's block honestly short
 * and an instructor's block a day, without either being classified.
 *
 * No server import here on purpose: the shape and the rule below are the part
 * worth testing, and `server-only` cannot be loaded under the unit runner.
 */
const workDayEntrySchema = z.object({
    schoolUuid: z.uuid(),
    schoolSlug: z.string().min(1),
    schoolName: z.string().min(1),
    lessonsToday: z.number().int().min(0),
    nextLessonAt: z.string().nullable(),
    outstandingDocumentation: z.number().int().min(0),
    activeStudents: z.number().int().min(0),
});

export const rawWorkDaySchema = createRawSchema(z.array(workDayEntrySchema));

export type WorkDayEntry = z.infer<typeof workDayEntrySchema>;

/**
 * Documentation waiting on this person is the only thing here that is late. A
 * full day of lessons is a busy day, not an overdue one, and the home screen
 * must not reorder itself for it.
 */
export const hasOverdueWork = (entries: readonly WorkDayEntry[]): boolean =>
    entries.some((entry) => entry.outstandingDocumentation > 0);
