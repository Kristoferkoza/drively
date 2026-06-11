import { z } from 'zod';

import { dateSchema, dateTimeSchema } from '@/lib/schemas/transforms';

import {
    driverZoneContentReportReasonSchema,
    driverZoneContentReportStatusSchema,
    driverZonePostKindSchema,
} from './enums';
import { driverZoneFilterOptionSchema } from './shared';

export const driverZoneModerationSubmissionSchema = z.object({
    uuid: z.uuid(),
    kind: driverZonePostKindSchema,
    kindLabel: z.string(),
    status: z.enum([
        'PENDING',
        'CHANGES_REQUESTED',
        'PUBLISHED',
        'REJECTED',
        'ARCHIVED',
    ]),
    statusLabel: z.string(),
    title: z.string(),
    excerpt: z.string(),
    content: z.string(),
    authorName: z.string(),
    authorEmail: z.string(),
    organizationName: z.string(),
    contentFreshnessStatus: z.string(),
    contentFreshnessStatusLabel: z.string(),
    contentFreshnessNote: z.string(),
    contentLastReviewedAt: dateTimeSchema.nullable(),
    employerVerificationStatus: z.string(),
    employerVerificationStatusLabel: z.string(),
    employerDescription: z.string(),
    employerWebsiteUrl: z.string(),
    externalUrl: z.string(),
    legalScope: z.string(),
    legalScopeLabel: z.string(),
    legalImpactLevel: z.string(),
    legalImpactLevelLabel: z.string(),
    effectiveFrom: dateSchema.nullable(),
    summaryForLearners: z.string(),
    summaryForSchools: z.string(),
    summaryForInstructors: z.string(),
    summaryForProfessionalDrivers: z.string(),
    lastVerifiedAt: dateTimeSchema.nullable(),
    checkedByName: z.string(),
    checkedByRole: z.string(),
    isLegalAlert: z.boolean(),
    legalAlertTitle: z.string(),
    legalAlertSummary: z.string(),
    legalAlertExpiresAt: dateTimeSchema.nullable(),
    contactEmail: z.string(),
    contactPhone: z.string(),
    city: z.string(),
    licenseCategory: z.string(),
    materialType: z.string(),
    materialTypeLabel: z.string(),
    learningCategory: z.string(),
    learningCategoryLabel: z.string(),
    courseStage: z.string(),
    courseStageLabel: z.string(),
    priceType: z.string(),
    priceTypeLabel: z.string(),
    materialDifficultyLevel: z.string(),
    materialDifficultyLevelLabel: z.string(),
    estimatedLearningMinutes: z.number().int().positive().nullable(),
    materialDurationRangeLabel: z.string(),
    learningGoal: z.string(),
    practiceTasks: z.string(),
    recommendedAfterProblem: z.string(),
    priceAmount: z.number().nonnegative().nullable(),
    priceCurrency: z.string(),
    purchaseUrl: z.string(),
    isDrivelyIntermediated: z.boolean(),
    requiresPayment: z.boolean().default(false),
    hasAccess: z.boolean().default(true),
    paymentSourceType: z.string().default(''),
    commercialLabel: z.string(),
    commercialLabelLabel: z.string(),
    authorRole: z.string(),
    authorCity: z.string(),
    authorSchoolName: z.string(),
    authorUrl: z.string(),
    authorBio: z.string(),
    authorVerificationStatus: z.string(),
    authorVerificationStatusLabel: z.string(),
    authorPublishedMaterialsCount: z.number().int().min(0),
    jobOfferType: z.string(),
    jobOfferTypeLabel: z.string(),
    jobContractType: z.string(),
    jobContractTypeLabel: z.string(),
    jobRequirements: z.string(),
    jobResponsibilities: z.string(),
    jobWorkMode: z.string(),
    jobWorkModeLabel: z.string(),
    jobWorkSystem: z.string(),
    jobSalary: z.string(),
    jobSalaryMin: z.number().int().nonnegative().nullable(),
    jobSalaryMax: z.number().int().nonnegative().nullable(),
    jobBenefits: z.string(),
    jobApplicationDeadline: dateSchema.nullable(),
    isRemoteRecruitment: z.boolean(),
    jobExperienceLevel: z.string(),
    jobExperienceLevelLabel: z.string(),
    moderationNote: z.string(),
    rejectionReason: z.string(),
    rejectionReasonLabel: z.string(),
    viewCount: z.number().int().min(0),
    ctaClickCount: z.number().int().min(0),
    tags: z.array(driverZoneFilterOptionSchema),
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
});

export const driverZoneModerationSubmissionQueueResponseSchema = z.object({
    items: z.array(driverZoneModerationSubmissionSchema),
    totalCount: z.number().int().min(0),
});

export const driverZoneMySubmissionQueueResponseSchema = z.object({
    items: z.array(driverZoneModerationSubmissionSchema),
    totalCount: z.number().int().min(0),
});

export const driverZoneSubmissionModerationResponseSchema = z.object({
    uuid: z.uuid(),
    status: z.enum([
        'PENDING',
        'CHANGES_REQUESTED',
        'PUBLISHED',
        'REJECTED',
        'ARCHIVED',
    ]),
    statusLabel: z.string(),
    rejectionReason: z.string(),
    rejectionReasonLabel: z.string(),
});

export const driverZoneModerationReportSchema = z.object({
    reason: driverZoneContentReportReasonSchema,
    reasonLabel: z.string(),
    status: driverZoneContentReportStatusSchema,
    statusLabel: z.string(),
    note: z.string(),
    userEmail: z.email(),
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
});

export const driverZoneModerationPostSchema = z.object({
    uuid: z.uuid(),
    kind: driverZonePostKindSchema,
    kindLabel: z.string(),
    status: z.enum([
        'PENDING',
        'CHANGES_REQUESTED',
        'PUBLISHED',
        'REJECTED',
        'ARCHIVED',
    ]),
    statusLabel: z.string(),
    title: z.string(),
    excerpt: z.string(),
    authorName: z.string(),
    organizationName: z.string(),
    city: z.string(),
    licenseCategory: z.string(),
    reportCount: z.number().int().min(0),
    viewCount: z.number().int().min(0),
    ctaClickCount: z.number().int().min(0),
    moderationNote: z.string(),
    publishedAt: dateTimeSchema.nullable(),
    updatedAt: dateTimeSchema,
    latestReports: z.array(driverZoneModerationReportSchema),
});

export const driverZoneModerationStatsBreakdownItemSchema = z.object({
    value: z.string(),
    label: z.string(),
    count: z.number().int().min(0),
});

export const driverZoneModerationStatsMostReportedPostSchema = z.object({
    uuid: z.uuid(),
    title: z.string(),
    kind: driverZonePostKindSchema,
    kindLabel: z.string(),
    reportCount: z.number().int().min(0),
});

export const driverZoneModerationStatsSchema = z.object({
    pendingSubmissionsCount: z.number().int().min(0),
    changesRequestedCount: z.number().int().min(0),
    reportedPostsCount: z.number().int().min(0),
    openReportsCount: z.number().int().min(0),
    publishedLast7DaysCount: z.number().int().min(0),
    rejectedLast7DaysCount: z.number().int().min(0),
    archivedLast7DaysCount: z.number().int().min(0),
    averageReviewHours: z.number().nonnegative().nullable(),
    oldestPendingSubmissionCreatedAt: dateTimeSchema.nullable(),
    mostReportedPost:
        driverZoneModerationStatsMostReportedPostSchema.nullable(),
    pendingByKind: z.array(driverZoneModerationStatsBreakdownItemSchema),
    rejectionReasons: z.array(driverZoneModerationStatsBreakdownItemSchema),
});

export const driverZoneModerationQueueResponseSchema = z.object({
    items: z.array(driverZoneModerationPostSchema),
    totalCount: z.number().int().min(0),
});

export const driverZoneModerationResolveResponseSchema = z.object({
    uuid: z.uuid(),
    status: z.enum([
        'PENDING',
        'CHANGES_REQUESTED',
        'PUBLISHED',
        'REJECTED',
        'ARCHIVED',
    ]),
    statusLabel: z.string(),
    resolvedCount: z.number().int().min(0),
});

export type DriverZoneModerationSubmission = z.infer<
    typeof driverZoneModerationSubmissionSchema
>;
export type DriverZoneModerationSubmissionQueueResponse = z.infer<
    typeof driverZoneModerationSubmissionQueueResponseSchema
>;
export type DriverZoneMySubmissionQueueResponse = z.infer<
    typeof driverZoneMySubmissionQueueResponseSchema
>;
export type DriverZoneSubmissionModerationResponse = z.infer<
    typeof driverZoneSubmissionModerationResponseSchema
>;
export type DriverZoneModerationReport = z.infer<
    typeof driverZoneModerationReportSchema
>;
export type DriverZoneModerationPost = z.infer<
    typeof driverZoneModerationPostSchema
>;
export type DriverZoneModerationStatsBreakdownItem = z.infer<
    typeof driverZoneModerationStatsBreakdownItemSchema
>;
export type DriverZoneModerationStatsMostReportedPost = z.infer<
    typeof driverZoneModerationStatsMostReportedPostSchema
>;
export type DriverZoneModerationStats = z.infer<
    typeof driverZoneModerationStatsSchema
>;
export type DriverZoneModerationQueueResponse = z.infer<
    typeof driverZoneModerationQueueResponseSchema
>;
export type DriverZoneModerationResolveResponse = z.infer<
    typeof driverZoneModerationResolveResponseSchema
>;
