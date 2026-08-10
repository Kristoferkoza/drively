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
    sourceLabel: z.string(),
    sourceUrl: z.string(),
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
    isDrivelyIntermediated: z.boolean(),
    requiresPayment: z.boolean().default(false),
    hasAccess: z.boolean().default(true),
    paymentSourceType: z.string().default(''),
    commercialLabel: z.string(),
    commercialLabelLabel: z.string(),
    authorRole: z.string(),
    authorCity: z.string(),
    authorSchoolName: z.string(),
    authorBio: z.string(),
    authorVerificationStatus: z.string(),
    authorVerificationStatusLabel: z.string(),
    authorPublishedMaterialsCount: z.number().int().min(0),
    isSaved: z.boolean(),
    isCompleted: z.boolean(),
    ratingAverage: z.number().min(0).max(5),
    ratingCount: z.number().int().min(0),
    viewCount: z.number().int().min(0),
    myRating: z.number().int().min(1).max(5).nullable(),
    isFeatured: z.boolean(),
    tags: z.array(driverZoneFilterOptionSchema),
    publishedAt: dateTimeSchema.nullable(),
    updatedAt: dateTimeSchema,
});

export const driverZonePostsResponseSchema = z.object({
    items: z.array(driverZonePostSchema),
    totalCount: z.number().int().min(0),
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
    tags: z.array(driverZoneFilterOptionSchema),
});

export type DriverZonePost = z.infer<typeof driverZonePostSchema>;
export type DriverZonePostsResponse = z.infer<
    typeof driverZonePostsResponseSchema
>;
export type DriverZonePostFilterOptions = z.infer<
    typeof driverZonePostFilterOptionsSchema
>;
