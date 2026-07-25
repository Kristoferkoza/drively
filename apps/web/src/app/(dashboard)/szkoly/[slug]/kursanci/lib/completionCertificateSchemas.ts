import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

// L26-DOC-07: zaświadczenie o ukończeniu szkolenia. Art. 27 ust. 4-5 ustawy o
// kierujących pojazdami pozwala je wydać wyłącznie po spełnieniu przesłanek —
// bramkę trzyma backend, a panel tylko nazywa jej wynik.
export const completionCertificateSchema = z.object({
    uuid: z.string(),
    number: z.string(),
    issuedAt: dateTimeSchema,
    issuedByName: z.string(),
});

export const completionRequirementSchema = z.object({
    key: z.string(),
    label: z.string(),
    met: z.boolean(),
});

export const completionCertificateStateSchema = z.object({
    // Kto podpisuje, rozstrzyga backend — panel tylko nazywa wynik polityki.
    canIssue: z.boolean(),
    eligible: z.boolean(),
    requirements: z.array(completionRequirementSchema),
    snapshot: z.object({
        theoryDone: z.string(),
        theoryRequired: z.string(),
        theoryAttendancePercent: z.number(),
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
