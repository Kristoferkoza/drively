import { z } from 'zod';

import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
} from '@/lib/schemas/transforms';

// What the school has to file with the starosta (art. 27 ust. 1).
// The product generates the document; the school files it, the same decision
// as PKK, and for the same reason: no integration exists to pretend about.
const authorityParticipantsReportSchema = z.object({
    schoolName: z.string(),
    generatedAt: dateTimeSchema,
    reportVersion: z.string(),
    legalBasis: z.string(),
    intakeFrom: dateSchema.nullable(),
    intakeTo: dateSchema.nullable(),
    participantCount: z.number(),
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

// Pkt 6: the annual report, filed by 31 January for the previous year.
const authorityAnnualReportSchema = z.object({
    schoolName: z.string(),
    generatedAt: dateTimeSchema,
    reportVersion: z.string(),
    legalBasis: z.string(),
    year: z.number(),
    deadline: dateSchema,
    availableYears: z.array(z.number()),
    categories: z.array(
        z.object({
            category: z.string(),
            startedCount: z.number(),
            closedCount: z.number(),
            completedCount: z.number(),
            interruptedCount: z.number(),
        }),
    ),
    startedTotal: z.number(),
    closedTotal: z.number(),
});

export const rawAuthorityAnnualReportSchema = createRawSchema(
    authorityAnnualReportSchema,
);

export const rawAuthorityParticipantsReportSchema = createRawSchema(
    authorityParticipantsReportSchema,
);

export type AuthorityParticipantsReport = z.infer<
    typeof authorityParticipantsReportSchema
>;
export type AuthorityAnnualReport = z.infer<typeof authorityAnnualReportSchema>;
