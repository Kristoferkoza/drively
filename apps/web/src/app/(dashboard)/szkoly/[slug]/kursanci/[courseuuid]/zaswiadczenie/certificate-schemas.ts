import { z } from 'zod';

import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
} from '@/lib/schemas/transforms';

// L26-DOC-07 slice 2/2: the printable certificate. Art. 27 allows electronic
// course records except this document, so the printed sheet is the only form
// the law recognises.
export const completionCertificateDocumentSchema = z.object({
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
        theoryHours: z.string(),
        practiceHours: z.string(),
        theoryAttendancePercent: z.number(),
    }),
});

export const rawCompletionCertificateDocumentSchema = createRawSchema(
    completionCertificateDocumentSchema,
);

export type CompletionCertificateDocument = z.infer<
    typeof completionCertificateDocumentSchema
>;
