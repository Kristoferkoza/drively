import { z } from 'zod';

import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
} from '@/lib/schemas/transforms';

// L26-LEX-04: what the school has to file with the starosta (art. 27 ust. 1).
// The product generates the document; the school files it, the same decision
// as PKK, and for the same reason: no integration exists to pretend about.
const authorityParticipantsReportSchema = z.object({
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

const authorityInternalExamReportSchema = z.object({
    schoolName: z.string(),
    generatedAt: dateTimeSchema,
    reportVersion: z.string(),
    legalBasis: z.string(),
    exams: z.array(
        z.object({
            examUuid: z.string(),
            fullName: z.string(),
            category: z.string(),
            scheduledAt: dateTimeSchema.nullable(),
        }),
    ),
});

// Pkt 4: participants of courses that ended. The 14-day clock runs from the
// closing date (L26-KUR-03), so the report carries the deadline rather than
// leaving the school to count.
const authorityCompletedParticipantsReportSchema = z.object({
    schoolName: z.string(),
    generatedAt: dateTimeSchema,
    reportVersion: z.string(),
    legalBasis: z.string(),
    reportingWindowDays: z.number(),
    lookbackDays: z.number(),
    participants: z.array(
        z.object({
            enrollmentUuid: z.string(),
            fullName: z.string(),
            category: z.string(),
            startedAt: dateSchema.nullable(),
            closedAt: dateTimeSchema,
            closureReasonLabel: z.string(),
            reportingDeadline: dateTimeSchema,
            daysLeft: z.number(),
            isOverdue: z.boolean(),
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
    deadline: z.string(),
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
export const rawAuthorityInternalExamReportSchema = createRawSchema(
    authorityInternalExamReportSchema,
);

export const rawAuthorityCompletedParticipantsReportSchema = createRawSchema(
    authorityCompletedParticipantsReportSchema,
);

export type AuthorityParticipantsReport = z.infer<
    typeof authorityParticipantsReportSchema
>;
export type AuthorityInternalExamReport = z.infer<
    typeof authorityInternalExamReportSchema
>;
export type AuthorityCompletedParticipantsReport = z.infer<
    typeof authorityCompletedParticipantsReportSchema
>;
export type AuthorityAnnualReport = z.infer<typeof authorityAnnualReportSchema>;
