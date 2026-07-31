import { z } from 'zod';

import { createRawSchema, dateSchema } from '@/lib/schemas/transforms';

// L26-AN-05: a handful of numbers the owner actually asks about. Money only
// arrives when the reader may see it — the backend decides, not the panel.
const schoolAnalyticsSchema = z.object({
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

// L26-AN-04: the school's own discovery funnel. There is no benchmark field
// here and there is not meant to be one — the owner's ruling of 2026-07-31 is
// that a school sees its own numbers, because with a dozen schools in a city an
// average is reversible to a single competitor.
const schoolFunnelSchema = z.object({
    windowDays: z.number(),
    steps: z.array(
        z.object({
            step: z.string(),
            label: z.string(),
            people: z.number(),
            conversionFromPrevious: z.number().nullable(),
        }),
    ),
    isMeasured: z.boolean(),
});

export const rawSchoolFunnelSchema = createRawSchema(schoolFunnelSchema);

export type SchoolFunnel = z.infer<typeof schoolFunnelSchema>;
