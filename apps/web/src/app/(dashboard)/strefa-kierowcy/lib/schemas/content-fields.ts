import { z } from 'zod';

import { dateSchema, dateTimeSchema } from '@/lib/schemas/transforms';

import { driverZonePostKindSchema } from './enums';
import { driverZoneFilterOptionSchema } from './shared';

/**
 * Fields shared, key for key, by a published post and a moderation
 * submission: everything about a Driver Zone content item except the
 * workflow-specific status/history fields that only the submission carries.
 */
export const driverZoneContentFieldsSchema = z.object({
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
    materialDifficultyLevel: z.string(),
    materialDifficultyLevelLabel: z.string(),
    estimatedLearningMinutes: z.number().int().positive().nullable(),
    materialDurationRangeLabel: z.string(),
    learningGoal: z.string(),
    practiceTasks: z.string(),
    recommendedAfterProblem: z.string(),
    isDrivelyIntermediated: z.boolean(),
    commercialLabel: z.string(),
    commercialLabelLabel: z.string(),
    authorRole: z.string(),
    authorCity: z.string(),
    authorSchoolName: z.string(),
    authorBio: z.string(),
    authorVerificationStatus: z.string(),
    authorVerificationStatusLabel: z.string(),
    authorPublishedMaterialsCount: z.number().int().min(0),
    viewCount: z.number().int().min(0),
    tags: z.array(driverZoneFilterOptionSchema),
    updatedAt: dateTimeSchema,
});
