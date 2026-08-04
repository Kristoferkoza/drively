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

// L26-AN-10 slice 2/8: how long the school makes people wait. `isMeasurable`
// is false for the one wait AN-006 names that the product does not record;
// the metric is still sent so the panel can say so instead of quietly omitting
// the question. `openCount` exists because a median over finished cases only
// is the most flattering number an SLA report can produce.
const schoolSlaSchema = z.object({
    windowDays: z.number(),
    metrics: z.array(
        z.object({
            metric: z.string(),
            label: z.string(),
            startLabel: z.string(),
            endLabel: z.string(),
            isMeasurable: z.boolean(),
            targetHours: z.number().nullable(),
            closedCount: z.number(),
            medianHours: z.number().nullable(),
            p90Hours: z.number().nullable(),
            overTargetCount: z.number(),
            openCount: z.number(),
            openOverdueCount: z.number(),
        }),
    ),
    isMeasured: z.boolean(),
});

export const rawSchoolSlaSchema = createRawSchema(schoolSlaSchema);

export type SchoolSla = z.infer<typeof schoolSlaSchema>;

// L26-AN-10 slice 3/8: what the school is owed, by age. Amounts are whole
// złote like everywhere else in the product. This endpoint is gated on
// `finances:view` rather than the wider student gate the rest of the module
// uses, so a reader without it gets a 403 and the section is replaced by a
// note rather than by an empty box.
const receivablesAgingSchema = z.object({
    asOf: dateSchema,
    buckets: z.array(
        z.object({
            bucket: z.string(),
            label: z.string(),
            amount: z.number(),
            studentCount: z.number(),
            installmentCount: z.number(),
        }),
    ),
    totalAmount: z.number(),
    overdueAmount: z.number(),
    overdueStudentCount: z.number(),
});

export const rawReceivablesAgingSchema = createRawSchema(
    receivablesAgingSchema,
);

export type ReceivablesAging = z.infer<typeof receivablesAgingSchema>;

// L26-AN-10 slice 5/8: capacity planning. The payload carries its inputs
// (free hours, cancellation rate, outstanding hours) next to the answer,
// because AN-009 asks for a first version somebody can check by hand.
const capacityPlanSchema = z.object({
    horizonWeeks: z.number(),
    windowFrom: dateSchema,
    windowTo: dateSchema,
    cancellationRate: z.number(),
    weeks: z.array(
        z.object({
            weekStart: dateSchema,
            availableHours: z.number(),
            scheduledHours: z.number(),
            freeHours: z.number(),
            effectiveFreeHours: z.number(),
            instructorCount: z.number(),
        }),
    ),
    outstandingHours: z.number(),
    effectiveSupplyHours: z.number(),
    balanceHours: z.number(),
    weeksToClearBacklog: z.number().nullable(),
    categoryQueues: z.array(
        z.object({
            category: z.string(),
            studentCount: z.number(),
            outstandingHours: z.number(),
        }),
    ),
    categoriesWithoutVehicle: z.array(z.string()),
    instructorsNeedingRelief: z.array(
        z.object({
            membershipUuid: z.string(),
            name: z.string(),
            queueCount: z.number(),
            freeHours: z.number(),
        }),
    ),
    estimatedDaysToFirstLesson: z.number().nullable(),
});

export const rawCapacityPlanSchema = createRawSchema(capacityPlanSchema);

export type CapacityPlan = z.infer<typeof capacityPlanSchema>;

// L26-AN-10 slice 6/8: how the reviews are moving. The rating distribution
// and the pending/hidden counts stay on the reviews page rather than being
// delivered a second time here. Every average carries its own sample size,
// and `unmeasurable` names the two questions AN-012 asked that the product
// does not record.
const reviewQualitySchema = z.object({
    windowFrom: dateSchema,
    windowTo: dateSchema,
    trend: z.array(
        z.object({
            month: z.string(),
            reviewCount: z.number(),
            averageRating: z.number(),
        }),
    ),
    newReviews: z.array(
        z.object({ month: z.string(), reviewCount: z.number() }),
    ),
    reviewCount: z.number(),
    withCommentCount: z.number(),
    commentShare: z.number().nullable(),
    byCategory: z.array(
        z.object({
            category: z.string(),
            categoryName: z.string(),
            reviewCount: z.number(),
            averageRating: z.number(),
        }),
    ),
    unmeasurable: z.array(
        z.object({
            metric: z.string(),
            label: z.string(),
            reason: z.string(),
        }),
    ),
});

export const rawReviewQualitySchema = createRawSchema(reviewQualitySchema);

export type ReviewQuality = z.infer<typeof reviewQualitySchema>;

// L26-AN-10 slice 7/8: what the cars did. `daysLeft` goes negative for a
// paper that already lapsed, which is the case the panel has to shout about
// rather than drop off a forward-looking list. `unmeasurable` names the
// questions AN-014 asks that the data cannot answer.
const fleetReportSchema = z.object({
    windowDays: z.number(),
    windowFrom: dateSchema,
    windowTo: dateSchema,
    vehicleCount: z.number(),
    activeCount: z.number(),
    inServiceCount: z.number(),
    totalHours: z.number(),
    totalLessonCount: z.number(),
    vehicles: z.array(
        z.object({
            vehicleUuid: z.string(),
            vehicle: z.string(),
            registrationNumber: z.string(),
            status: z.string(),
            category: z.string(),
            lessonCount: z.number(),
            hours: z.number(),
        }),
    ),
    byCategory: z.array(
        z.object({
            category: z.string(),
            lessonCount: z.number(),
            hours: z.number(),
        }),
    ),
    idleVehicles: z.array(
        z.object({
            vehicleUuid: z.string(),
            vehicle: z.string(),
            registrationNumber: z.string(),
            status: z.string(),
        }),
    ),
    expiringDocuments: z.array(
        z.object({
            vehicleUuid: z.string(),
            vehicle: z.string(),
            registrationNumber: z.string(),
            document: z.string(),
            documentLabel: z.string(),
            validUntil: dateSchema,
            daysLeft: z.number(),
        }),
    ),
    unmeasurable: z.array(
        z.object({
            metric: z.string(),
            label: z.string(),
            reason: z.string(),
        }),
    ),
});

export const rawFleetReportSchema = createRawSchema(fleetReportSchema);

export type FleetReport = z.infer<typeof fleetReportSchema>;

// L26-AN-10 slice 8/8: what paperwork is missing, and whose. The
// per-instructor breakdown travels only through the school-scoped panel:
// AN-015 asks for it and forbids a public ranking in the same sentence.
const documentationReportSchema = z.object({
    windowDays: z.number(),
    windowFrom: dateSchema,
    windowTo: dateSchema,
    lessonsWithoutEntryCount: z.number(),
    lessonsWithoutEntry: z.array(
        z.object({
            lessonUuid: z.string(),
            date: dateSchema,
            instructor: z.string(),
        }),
    ),
    entriesWithoutSignatureCount: z.number(),
    entriesWithoutInstructorSignature: z.number(),
    entriesWithoutStudentSignature: z.number(),
    coursesReadyForExport: z.array(
        z.object({
            enrollmentUuid: z.string(),
            student: z.string(),
            lessonCount: z.number(),
        }),
    ),
    amendments: z.object({
        total: z.number(),
        pending: z.number(),
        approved: z.number(),
        rejected: z.number(),
    }),
    certificatesIssued: z.number(),
    certificatesRefused: z.number(),
    instructorGaps: z.array(
        z.object({
            membershipUuid: z.string(),
            name: z.string(),
            lessonsWithoutEntry: z.number(),
            entriesWithoutSignature: z.number(),
        }),
    ),
    unmeasurable: z.array(
        z.object({
            metric: z.string(),
            label: z.string(),
            reason: z.string(),
        }),
    ),
});

export const rawDocumentationReportSchema = createRawSchema(
    documentationReportSchema,
);

export type DocumentationReport = z.infer<typeof documentationReportSchema>;
