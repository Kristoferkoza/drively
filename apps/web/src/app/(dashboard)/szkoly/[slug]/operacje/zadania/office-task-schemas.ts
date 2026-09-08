import { z } from 'zod';

import { createRawSchema, dateSchema } from '@/lib/schemas/transforms';

// L26-OPS-04: work the inbox cannot derive, because it exists only because
// somebody said so.
const officeTaskListSchema = z.object({
    tasks: z.array(
        z.object({
            uuid: z.string(),
            title: z.string(),
            note: z.string(),
            dueOn: dateSchema.nullable(),
            status: z.string(),
            isOverdue: z.boolean(),
            assigneeName: z.string(),
            studentName: z.string(),
        }),
    ),
    openCount: z.number(),
    overdueCount: z.number(),
});

export const rawOfficeTaskListSchema = createRawSchema(officeTaskListSchema);

export type OfficeTaskList = z.infer<typeof officeTaskListSchema>;

export const officeTaskFormSchema = z.object({
    schoolSlug: z.string().min(1),
    title: z.string().min(1, 'Zadanie musi mieć tytuł.').max(160),
    note: z.string().max(500).optional(),
    dueOn: z.string().optional(),
    // QA-44: optional here, required by the form only when the office has more
    // than one branch to choose between, the same rule the theory class and the
    // learner enrolment follow (QA-30).
    branchUuid: z.string().optional(),
});

export const officeTaskToggleSchema = z.object({
    schoolSlug: z.string().min(1),
    taskUuid: z.string().min(1),
    done: z.string(),
});
