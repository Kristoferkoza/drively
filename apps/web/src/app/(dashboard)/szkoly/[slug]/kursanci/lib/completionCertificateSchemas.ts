import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

// L26-DOC-07: certificate of completed training. Art. 27 ust. 4-5 of the driver
// licensing act allows issuing it only once the statutory conditions are met,
// the backend holds that gate and the panel only names its outcome.
const completionCertificateSchema = z.object({
    uuid: z.string(),
    number: z.string(),
    issuedAt: dateTimeSchema,
    issuedByName: z.string(),
});

const completionRequirementSchema = z.object({
    key: z.string(),
    label: z.string(),
    met: z.boolean(),
});

const completionCertificateStateSchema = z.object({
    // Who may sign is decided by the backend; the panel names the outcome.
    canIssue: z.boolean(),
    eligible: z.boolean(),
    requirements: z.array(completionRequirementSchema),
    snapshot: z.object({
        theoryDone: z.string(),
        theoryRequired: z.string(),
        theoryAttendancePercent: z.number(),
        theoryExemptStateExam: z.boolean(),
        practiceDone: z.string(),
        practiceRequired: z.string(),
        internalTheoryExamPassed: z.boolean(),
        internalPracticalExamPassed: z.boolean(),
    }),
    certificate: completionCertificateSchema.nullable(),
});

export const rawCompletionCertificateStateSchema = createRawSchema(
    completionCertificateStateSchema,
);

export type CompletionCertificateState = z.infer<
    typeof completionCertificateStateSchema
>;
