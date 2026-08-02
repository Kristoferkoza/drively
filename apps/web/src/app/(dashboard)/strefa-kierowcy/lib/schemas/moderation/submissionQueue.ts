import { z } from 'zod';

import { dateSchema, dateTimeSchema } from '@/lib/schemas/transforms';

import { driverZonePostKindSchema } from '../enums';
import { driverZoneFilterOptionSchema } from '../shared';
import { driverZoneModerationStatusSchema } from './status';

const driverZoneSubmissionStatusHistorySchema = z.object({
    oldStatus: z.string(),
    oldStatusLabel: z.string(),
    newStatus: driverZoneModerationStatusSchema,
    newStatusLabel: z.string(),
    actorName: z.string(),
    note: z.string(),
    rejectionReason: z.string(),
    rejectionReasonLabel: z.string(),
    createdAt: dateTimeSchema,
});

export const driverZoneModerationSubmissionSchema = z.object({
    uuid: z.uuid(),
    kind: driverZonePostKindSchema,
    kindLabel: z.string(),
    // L26-DZ-06: filed by the source watcher rather than typed by a person.
    isEditorialDraft: z.boolean().optional().default(false),
    status: driverZoneModerationStatusSchema,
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
    statusHistory: z.array(driverZoneSubmissionStatusHistorySchema),
    expiresAt: dateTimeSchema.nullable(),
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
    status: driverZoneModerationStatusSchema,
    statusLabel: z.string(),
    rejectionReason: z.string(),
    rejectionReasonLabel: z.string(),
});

export type DriverZoneSubmissionStatusHistory = z.infer<
    typeof driverZoneSubmissionStatusHistorySchema
>;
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
