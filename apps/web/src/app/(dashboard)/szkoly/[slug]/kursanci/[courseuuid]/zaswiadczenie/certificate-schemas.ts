import { z } from 'zod';

import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
    decimalNumberSchema,
    nullableDecimalNumberSchema,
} from '@/lib/schemas/transforms';

// The printable certificate. Art. 27 allows electronic
// course records except this document, so the printed sheet is the only form
// the law recognises.
const completionCertificateDocumentSchema = z.object({
    number: z.string(),
    issuedAt: dateTimeSchema,
    issuedByName: z.string(),
    templateVersion: z.string(),
    legalBasis: z.string(),
    school: z.object({
        name: z.string(),
        city: z.string(),
        street: z.string(),
        registryNumber: z.string(),
    }),
    student: z.object({
        fullName: z.string(),
        birthDate: dateSchema.nullable(),
    }),
    training: z.object({
        category: z.string(),
        courseLabel: z.string(),
        startedAt: dateSchema.nullable(),
        closedAt: dateTimeSchema.nullable(),
        theoryHours: decimalNumberSchema,
        // Null on a certificate issued before the snapshot kept first aid.
        firstAidHours: nullableDecimalNumberSchema,
        practiceHours: decimalNumberSchema,
        theoryAttendancePercent: z.number(),
        // Empty when the attendance register is the source.
        theorySourceLabel: z.string(),
    }),
});

export const rawCompletionCertificateDocumentSchema = createRawSchema(
    completionCertificateDocumentSchema,
);

export type CompletionCertificateDocument = z.infer<
    typeof completionCertificateDocumentSchema
>;
