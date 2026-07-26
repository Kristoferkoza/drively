import { z } from 'zod';

import { createRawSchema, dateSchema } from '@/lib/schemas/transforms';

// L26-AN-05: a handful of numbers the owner actually asks about. Money only
// arrives when the reader may see it — the backend decides, not the panel.
export const schoolAnalyticsSchema = z.object({
    windowFrom: dateSchema,
    windowTo: dateSchema,
    enrollmentsByMonth: z.array(
        z.object({ month: z.string(), count: z.number() }),
    ),
    lessonsByMonth: z.array(z.object({ month: z.string(), count: z.number() })),
    progressBands: z.array(z.object({ label: z.string(), count: z.number() })),
    activeStudentCount: z.number(),
    showMoney: z.boolean(),
    money: z
        .object({
            paidCount: z.number(),
            totalCount: z.number(),
            paidAmount: z.number(),
            outstandingAmount: z.number(),
        })
        .nullable(),
});

export const rawSchoolAnalyticsSchema = createRawSchema(schoolAnalyticsSchema);

export type SchoolAnalytics = z.infer<typeof schoolAnalyticsSchema>;
