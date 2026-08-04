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

// L26-AN-07: the operational funnel, from an inquiry to the state exam, plus
// churn. `isCohort` says whether a step follows the same people as the one
// below it — the inquiry step does not, and the panel has to be able to say so.
const trainingFunnelSchema = z.object({
    windowDays: z.number(),
    steps: z.array(
        z.object({
            step: z.string(),
            label: z.string(),
            people: z.number(),
            isCohort: z.boolean(),
            conversionFromPrevious: z.number().nullable(),
        }),
    ),
    churn: z.object({
        interrupted: z.number(),
        interruptedBeforeFirstLesson: z.number(),
        rate: z.number().nullable(),
    }),
    isMeasured: z.boolean(),
});

export const rawTrainingFunnelSchema = createRawSchema(trainingFunnelSchema);

export type TrainingFunnel = z.infer<typeof trainingFunnelSchema>;

// L26-AN-10: a snapshot of where the open courses are standing. `overdueDays`
// is the threshold the backend judged the stage against, sent so the panel can
// name it instead of hard-coding the same number a second time, and
// `measuredCount` says how much of the stage the median actually covers.
const studentPipelineSchema = z.object({
    windowFrom: dateSchema,
    windowTo: dateSchema,
    stages: z.array(
        z.object({
            stage: z.string(),
            label: z.string(),
            count: z.number(),
            medianDaysInStage: z.number().nullable(),
            overdueDays: z.number().nullable(),
            overdueCount: z.number(),
            measuredCount: z.number(),
        }),
    ),
    totalCount: z.number(),
    unclassifiedCount: z.number(),
});

export const rawStudentPipelineSchema = createRawSchema(studentPipelineSchema);

export type StudentPipeline = z.infer<typeof studentPipelineSchema>;
