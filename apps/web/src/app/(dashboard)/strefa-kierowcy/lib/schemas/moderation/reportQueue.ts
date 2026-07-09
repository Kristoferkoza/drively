import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

import {
    driverZoneContentReportReasonSchema,
    driverZoneContentReportStatusSchema,
    driverZonePostKindSchema,
} from '../enums';
import { driverZoneModerationStatusSchema } from './status';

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
    status: driverZoneModerationStatusSchema,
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

export const driverZoneModerationQueueResponseSchema = z.object({
    items: z.array(driverZoneModerationPostSchema),
    totalCount: z.number().int().min(0),
});

export const driverZoneModerationResolveResponseSchema = z.object({
    uuid: z.uuid(),
    status: driverZoneModerationStatusSchema,
    statusLabel: z.string(),
    resolvedCount: z.number().int().min(0),
});

export type DriverZoneModerationReport = z.infer<
    typeof driverZoneModerationReportSchema
>;
export type DriverZoneModerationPost = z.infer<
    typeof driverZoneModerationPostSchema
>;
export type DriverZoneModerationQueueResponse = z.infer<
    typeof driverZoneModerationQueueResponseSchema
>;
export type DriverZoneModerationResolveResponse = z.infer<
    typeof driverZoneModerationResolveResponseSchema
>;
