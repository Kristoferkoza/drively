import { z } from 'zod';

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

export type DriverZoneSubmissionModerationAction = z.infer<
    typeof driverZoneSubmissionModerationActionSchema
>;
export type DriverZoneSubmissionRejectionReason = z.infer<
    typeof driverZoneSubmissionRejectionReasonSchema
>;
