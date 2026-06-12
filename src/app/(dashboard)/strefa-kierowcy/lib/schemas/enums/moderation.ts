import { z } from 'zod';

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

export type DriverZoneModerationAction = z.infer<
    typeof driverZoneModerationActionSchema
>;
export type DriverZoneSubmissionModerationAction = z.infer<
    typeof driverZoneSubmissionModerationActionSchema
>;
export type DriverZoneSubmissionRejectionReason = z.infer<
    typeof driverZoneSubmissionRejectionReasonSchema
>;
export type DriverZoneContentReportStatus = z.infer<
    typeof driverZoneContentReportStatusSchema
>;
export type DriverZoneContentReportReason = z.infer<
    typeof driverZoneContentReportReasonSchema
>;
