import { z } from 'zod';

import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
} from '@/lib/schemas/transforms';

// L26-LEX-04: what the school has to file with the starosta (art. 27 ust. 1).
// The product generates the document; the school files it — the same decision
// as PKK, and for the same reason: no integration exists to pretend about.
export const authorityParticipantsReportSchema = z.object({
    schoolName: z.string(),
    generatedAt: dateTimeSchema,
    reportVersion: z.string(),
    legalBasis: z.string(),
    firstSession: z
        .object({
            topic: z.string(),
            location: z.string(),
            startsAt: dateTimeSchema,
        })
        .nullable(),
    participants: z.array(
        z.object({
            enrollmentUuid: z.string(),
            fullName: z.string(),
            category: z.string(),
            startedAt: dateSchema.nullable(),
        }),
    ),
});

export const authorityInternalExamReportSchema = z.object({
    schoolName: z.string(),
    generatedAt: dateTimeSchema,
    reportVersion: z.string(),
    legalBasis: z.string(),
    exams: z.array(
        z.object({
            examUuid: z.string(),
            fullName: z.string(),
            category: z.string(),
            type: z.string(),
            scheduledAt: dateTimeSchema.nullable(),
        }),
    ),
});

export const rawAuthorityParticipantsReportSchema = createRawSchema(
    authorityParticipantsReportSchema,
);
export const rawAuthorityInternalExamReportSchema = createRawSchema(
    authorityInternalExamReportSchema,
);

export type AuthorityParticipantsReport = z.infer<
    typeof authorityParticipantsReportSchema
>;
export type AuthorityInternalExamReport = z.infer<
    typeof authorityInternalExamReportSchema
>;
