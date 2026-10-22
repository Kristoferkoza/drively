import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';
import { formalitiesStatusSchema } from '@/lib/status/readiness';

const instructorAssignmentProposalStatusSchema = z.enum([
    'PENDING',
    'ACCEPTED',
    'DECLINED',
    'EXPIRED',
    'CANCELLED',
]);

export const instructorAssignmentProposalReasonSchema = z.enum([
    'LONG_WAIT',
    'VACATION',
    'NO_AVAILABILITY',
    'ORGANIZATION_CHANGE',
    'OTHER',
]);

export const instructorAssignmentProposalSchema = z.object({
    uuid: z.uuid(),
    status: instructorAssignmentProposalStatusSchema,
    reason: instructorAssignmentProposalReasonSchema,
    reasonLabel: z.string(),
    proposedInstructorUuid: z.uuid(),
    proposedInstructorName: z.string(),
    previousPreferredInstructorUuid: z.uuid().nullable(),
    previousPreferredInstructorName: z.string().nullable(),
    previousAssignedInstructorUuid: z.uuid().nullable(),
    previousAssignedInstructorName: z.string(),
    message: z.string(),
    responseNote: z.string(),
    expiresAt: dateTimeSchema,
    respondedAt: dateTimeSchema.nullable(),
    createdByName: z.string(),
    createdAt: dateTimeSchema,
    isActive: z.boolean(),
});

const studentWaitEstimateLevelSchema = z.enum([
    'ASSIGNED',
    'UNKNOWN',
    'SHORT',
    'MEDIUM',
    'LONG',
    'VERY_LONG',
]);

export const studentWaitEstimateSchema = z.object({
    level: studentWaitEstimateLevelSchema,
    label: z.string(),
    description: z.string(),
    queuePosition: z.number().int().min(1).nullable(),
    waitingStudentsCount: z.number().int().min(0),
    instructorActiveStudentsCount: z.number().int().min(0).nullable(),
});

export const waitingInstructorFormalitiesSchema = z.object({
    status: formalitiesStatusSchema,
    label: z.string(),
    missingCount: z.number().int().min(0),
    acceptedCount: z.number().int().min(0),
    requiredCount: z.number().int().min(0),
});

export const waitingInstructorActiveProposalSchema = z.object({
    uuid: z.uuid(),
    proposedInstructorName: z.string(),
    reason: instructorAssignmentProposalReasonSchema,
    reasonLabel: z.string(),
    expiresAt: dateTimeSchema,
    createdAt: dateTimeSchema,
});
