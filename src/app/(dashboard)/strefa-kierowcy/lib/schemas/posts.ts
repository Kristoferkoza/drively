import { z } from 'zod';

import { dateSchema, dateTimeSchema } from '@/lib/schemas/transforms';

import { driverZonePostKindSchema } from './enums';
import { driverZoneFilterOptionSchema } from './shared';

export const driverZonePostSchema = z.object({
    uuid: z.uuid(),
    kind: driverZonePostKindSchema,
    kindLabel: z.string(),
    title: z.string(),
    excerpt: z.string(),
    content: z.string(),
    authorName: z.string(),
    organizationName: z.string(),
    contentFreshnessStatus: z.string(),
    contentFreshnessStatusLabel: z.string(),
    contentFreshnessNote: z.string(),
    contentLastReviewedAt: dateTimeSchema.nullable(),
    employerVerificationStatus: z.string(),
    employerVerificationStatusLabel: z.string(),
    employerDescription: z.string(),
    employerWebsiteUrl: z.string(),
    sourceLabel: z.string(),
    sourceUrl: z.string(),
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
    isSaved: z.boolean(),
    isCompleted: z.boolean(),
    ratingAverage: z.number().min(0).max(5),
    ratingCount: z.number().int().min(0),
    viewCount: z.number().int().min(0),
    ctaClickCount: z.number().int().min(0),
    myRating: z.number().int().min(1).max(5).nullable(),
    isFeatured: z.boolean(),
    isReportedByMe: z.boolean(),
    tags: z.array(driverZoneFilterOptionSchema),
    publishedAt: dateTimeSchema.nullable(),
    updatedAt: dateTimeSchema,
    expiresAt: dateTimeSchema.nullable(),
});

export const driverZonePostsResponseSchema = z.object({
    items: z.array(driverZonePostSchema),
    totalCount: z.number().int().min(0),
});

export const driverZonePostKindOptionSchema = z.object({
    value: driverZonePostKindSchema,
    label: z.string(),
});

export const driverZonePostKindsResponseSchema = z.object({
    items: z.array(driverZonePostKindOptionSchema),
});

export const driverZonePostFilterOptionsSchema = z.object({
    licenseCategories: z.array(driverZoneFilterOptionSchema),
    cities: z.array(driverZoneFilterOptionSchema),
    materialTypes: z.array(driverZoneFilterOptionSchema),
    learningCategories: z.array(driverZoneFilterOptionSchema),
    courseStages: z.array(driverZoneFilterOptionSchema),
    priceTypes: z.array(driverZoneFilterOptionSchema),
    materialDifficultyLevels: z.array(driverZoneFilterOptionSchema),
    materialDurationRanges: z.array(driverZoneFilterOptionSchema),
    authorVerificationStatuses: z.array(driverZoneFilterOptionSchema),
    publishedAtRanges: z.array(driverZoneFilterOptionSchema),
    effectiveFromRanges: z.array(driverZoneFilterOptionSchema),
    lastVerifiedAtRanges: z.array(driverZoneFilterOptionSchema),
    legalScopes: z.array(driverZoneFilterOptionSchema),
    legalImpactLevels: z.array(driverZoneFilterOptionSchema),
    contentFreshnessStatuses: z.array(driverZoneFilterOptionSchema),
    jobOfferTypes: z.array(driverZoneFilterOptionSchema),
    jobWorkModes: z.array(driverZoneFilterOptionSchema),
    employerVerificationStatuses: z.array(driverZoneFilterOptionSchema),
    jobContractTypes: z.array(driverZoneFilterOptionSchema),
    jobExperienceLevels: z.array(driverZoneFilterOptionSchema),
    jobSalaryRanges: z.array(driverZoneFilterOptionSchema),
    tags: z.array(driverZoneFilterOptionSchema),
});

export const driverZoneSubmissionLimitStatusSchema = z.object({
    kind: driverZonePostKindSchema,
    kindLabel: z.string(),
    trustLevel: z.string(),
    trustLevelLabel: z.string(),
    dailyLimit: z.number().int().min(0),
    dailyUsed: z.number().int().min(0),
    monthlyLimit: z.number().int().min(0),
    monthlyUsed: z.number().int().min(0),
    cooldownSeconds: z.number().int().min(0),
    cooldownRemainingSeconds: z.number().int().min(0),
    canSubmit: z.boolean(),
    blockingReason: z.string(),
});

export const driverZoneSubmissionLimitsResponseSchema = z.object({
    items: z.array(driverZoneSubmissionLimitStatusSchema),
});

export type DriverZonePost = z.infer<typeof driverZonePostSchema>;
export type DriverZonePostsResponse = z.infer<
    typeof driverZonePostsResponseSchema
>;
export type DriverZonePostKindOption = z.infer<
    typeof driverZonePostKindOptionSchema
>;
export type DriverZonePostFilterOptions = z.infer<
    typeof driverZonePostFilterOptionsSchema
>;
export type DriverZoneSubmissionLimitStatus = z.infer<
    typeof driverZoneSubmissionLimitStatusSchema
>;
export type DriverZoneSubmissionLimitsResponse = z.infer<
    typeof driverZoneSubmissionLimitsResponseSchema
>;
