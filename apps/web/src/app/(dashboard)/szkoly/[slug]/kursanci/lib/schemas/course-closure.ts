import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

// Closing a course writes the training register entry (§ 17). It is
// one-way: a course that resumes is a new enrollment.
const courseClosureStateSchema = z.object({
    closedAt: dateTimeSchema.nullable(),
    closureReason: z.string(),
    closureNote: z.string(),
    closedByName: z.string(),
    closedTheoryHours: z.number().nullable(),
    closedPracticeHours: z.string().nullable(),
    reasons: z.array(z.object({ value: z.string(), label: z.string() })),
});

export const rawCourseClosureStateSchema = createRawSchema(
    courseClosureStateSchema,
);

export type CourseClosureState = z.infer<typeof courseClosureStateSchema>;

export const getClosureReasonLabel = (state: CourseClosureState): string =>
    state.reasons.find((option) => option.value === state.closureReason)
        ?.label ?? state.closureReason;

export const courseClosureFormSchema = z.object({
    schoolSlug: z.string().min(1),
    courseUuid: z.string().min(1),
    reason: z.enum(['COMPLETED', 'INTERRUPTED']),
    note: z.string(),
});
