import { z } from 'zod';

export const driverZonePostKindSchema = z.enum([
    'EDUCATIONAL_MATERIAL',
    'LEGAL_UPDATE',
    'JOB_OFFER',
]);

export const driverZoneJobOfferTypeSchema = z.enum([
    'DRIVER_CATEGORY_B',
    'DELIVERY_DRIVER',
    'COURIER',
    'VAN_DRIVER',
    'DRIVER_CATEGORY_C',
    'DRIVER_CATEGORY_CE',
    'BUS_DRIVER',
    'INTERNATIONAL_TRANSPORT',
    'LOCAL_TRANSPORT',
    'SEASONAL_WORK',
    'INTERNSHIP',
]);

export const driverZoneJobWorkModeSchema = z.enum([
    'LOCAL',
    'NATIONAL',
    'INTERNATIONAL',
    'MIXED',
]);

export const driverZoneJobExperienceLevelSchema = z.enum([
    'NO_EXPERIENCE',
    'EXPERIENCE_WELCOME',
    'EXPERIENCE_REQUIRED',
    'PROFESSIONAL_EXPERIENCE',
]);

export const driverZoneEmployerVerificationStatusSchema = z.enum([
    'UNVERIFIED',
    'VERIFIED_COMPANY',
    'DRIVELY_PARTNER',
]);

export const driverZoneJobContractTypeSchema = z.enum([
    'EMPLOYMENT_CONTRACT',
    'B2B',
    'MANDATE_CONTRACT',
    'TEMPORARY_CONTRACT',
]);

export const driverZoneJobSalaryRangeSchema = z.enum([
    'UP_TO_6000',
    'FROM_6000_TO_9000',
    'FROM_9000_TO_12000',
    'FROM_12000',
]);

export const driverZoneMaterialTypeSchema = z.enum([
    'VIDEO',
    'PDF',
    'ARTICLE',
    'ONLINE_COURSE',
    'CHECKLIST',
    'EBOOK',
    'EXAM_ROUTE',
    'EXERCISES',
]);

export const driverZoneLearningCategorySchema = z.enum([
    'THEORY',
    'MANEUVERING_AREA',
    'PARKING',
    'INTERSECTIONS',
    'ROUNDABOUTS',
    'CITY_DRIVING',
    'FIRST_AID',
    'ROAD_SIGNS',
    'EXAM_STRESS',
    'PRACTICAL_EXAM',
    'THEORY_EXAM',
]);

export const driverZoneCourseStageSchema = z.enum([
    'BEFORE_COURSE',
    'THEORY_IN_PROGRESS',
    'FIRST_DRIVES',
    'BEFORE_INTERNAL_EXAM',
    'BEFORE_STATE_EXAM',
    'AFTER_FAILED_EXAM',
    'AFTER_PASSED_EXAM',
]);

export const driverZoneMaterialPriceTypeSchema = z.enum([
    'FREE',
    'PAID',
    'FREEMIUM',
]);

export const driverZoneMaterialDifficultyLevelSchema = z.enum([
    'BASIC',
    'INTERMEDIATE',
    'ADVANCED',
]);

export const driverZoneMaterialDurationRangeSchema = z.enum([
    'UP_TO_15',
    'FROM_15_TO_30',
    'FROM_30_TO_60',
    'FROM_60',
]);

export const driverZoneCommercialLabelSchema = z.enum([
    'PARTNER_MATERIAL',
    'EXTERNAL_OFFER',
    'PROMOTED',
]);

export const driverZoneAuthorVerificationStatusSchema = z.enum([
    'VERIFIED_INSTRUCTOR',
    'VERIFIED_SCHOOL',
    'DRIVELY_PARTNER',
]);

export const driverZoneLegalUpdateScopeSchema = z.enum(['NATIONAL', 'LOCAL']);

export const driverZoneLegalImpactLevelSchema = z.enum([
    'INFORMATIONAL',
    'IMPORTANT_FOR_LEARNERS',
    'IMPORTANT_FOR_SCHOOLS',
    'IMPORTANT_FOR_INSTRUCTORS',
    'IMPORTANT_FOR_PROFESSIONAL_DRIVERS',
]);

export const driverZoneContentFreshnessStatusSchema = z.enum([
    'CURRENT',
    'NEEDS_REVIEW',
    'OUTDATED',
    'ARCHIVAL',
]);

export const driverZonePostSortSchema = z.enum([
    'NEWEST',
    'FEATURED',
    'HIGHEST_RATED',
    'POPULAR',
]);

export const driverZoneModerationActionSchema = z.enum(['RESTORE', 'ARCHIVE']);

export const driverZoneSubmissionModerationActionSchema = z.enum([
    'PUBLISH',
    'REQUEST_CHANGES',
    'REJECT',
]);

export const driverZoneSubmissionRejectionReasonSchema = z.enum([
    'SPAM',
    'LOW_QUALITY',
    'WRONG_CATEGORY',
    'UNCLEAR_OFFER',
    'RULES_VIOLATION',
    'MISSING_AUTHOR_DATA',
    'OTHER',
]);

export const driverZoneContentReportStatusSchema = z.enum(['OPEN', 'RESOLVED']);

export const driverZoneContentReportReasonSchema = z.enum([
    'SPAM',
    'SCAM',
    'OUTDATED',
    'FACTUAL_ERROR',
    'RULES_VIOLATION',
    'OTHER',
]);

export type DriverZonePostKind = z.infer<typeof driverZonePostKindSchema>;
export type DriverZoneJobOfferType = z.infer<typeof driverZoneJobOfferTypeSchema>;
export type DriverZoneJobWorkMode = z.infer<typeof driverZoneJobWorkModeSchema>;
export type DriverZoneJobExperienceLevel = z.infer<typeof driverZoneJobExperienceLevelSchema>;
export type DriverZoneEmployerVerificationStatus = z.infer<typeof driverZoneEmployerVerificationStatusSchema>;
export type DriverZoneJobContractType = z.infer<typeof driverZoneJobContractTypeSchema>;
export type DriverZoneJobSalaryRange = z.infer<typeof driverZoneJobSalaryRangeSchema>;
export type DriverZoneMaterialType = z.infer<typeof driverZoneMaterialTypeSchema>;
export type DriverZoneLearningCategory = z.infer<typeof driverZoneLearningCategorySchema>;
export type DriverZoneCourseStage = z.infer<typeof driverZoneCourseStageSchema>;
export type DriverZoneMaterialPriceType = z.infer<typeof driverZoneMaterialPriceTypeSchema>;
export type DriverZoneMaterialDifficultyLevel = z.infer<typeof driverZoneMaterialDifficultyLevelSchema>;
export type DriverZoneMaterialDurationRange = z.infer<typeof driverZoneMaterialDurationRangeSchema>;
export type DriverZoneCommercialLabel = z.infer<typeof driverZoneCommercialLabelSchema>;
export type DriverZoneAuthorVerificationStatus = z.infer<typeof driverZoneAuthorVerificationStatusSchema>;
export type DriverZoneLegalUpdateScope = z.infer<typeof driverZoneLegalUpdateScopeSchema>;
export type DriverZoneLegalImpactLevel = z.infer<typeof driverZoneLegalImpactLevelSchema>;
export type DriverZoneContentFreshnessStatus = z.infer<typeof driverZoneContentFreshnessStatusSchema>;
export type DriverZonePostSort = z.infer<typeof driverZonePostSortSchema>;
export type DriverZoneModerationAction = z.infer<typeof driverZoneModerationActionSchema>;
export type DriverZoneSubmissionModerationAction = z.infer<typeof driverZoneSubmissionModerationActionSchema>;
export type DriverZoneSubmissionRejectionReason = z.infer<typeof driverZoneSubmissionRejectionReasonSchema>;
export type DriverZoneContentReportStatus = z.infer<typeof driverZoneContentReportStatusSchema>;
export type DriverZoneContentReportReason = z.infer<typeof driverZoneContentReportReasonSchema>;
