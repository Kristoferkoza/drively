import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

import { driverZoneContentFieldsSchema } from '../content-fields';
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

export const driverZoneModerationSubmissionSchema =
    driverZoneContentFieldsSchema.extend({
        // L26-DZ-06: filed by the source watcher rather than typed by a person.
        isEditorialDraft: z.boolean().optional().default(false),
        status: driverZoneModerationStatusSchema,
        statusLabel: z.string(),
        authorEmail: z.string(),
        moderationNote: z.string(),
        rejectionReason: z.string(),
        rejectionReasonLabel: z.string(),
        statusHistory: z.array(driverZoneSubmissionStatusHistorySchema),
        createdAt: dateTimeSchema,
    });

export const driverZoneModerationSubmissionQueueResponseSchema = z.object({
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
export type DriverZoneSubmissionModerationResponse = z.infer<
    typeof driverZoneSubmissionModerationResponseSchema
>;
