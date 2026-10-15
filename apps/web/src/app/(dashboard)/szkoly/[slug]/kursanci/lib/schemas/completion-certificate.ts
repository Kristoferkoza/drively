import { z } from 'zod';

import {
    createRawSchema,
    dateTimeSchema,
    decimalNumberSchema,
} from '@/lib/schemas/transforms';

// Certificate of completed training. Art. 27 ust. 4-5 of the driver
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
        theoryDone: decimalNumberSchema,
        theoryRequired: decimalNumberSchema,
        firstAidDone: decimalNumberSchema,
        firstAidRequired: decimalNumberSchema,
        theoryAttendancePercent: z.number(),
        // Empty when the attendance register is the source.
        theorySourceLabel: z.string(),
        theoryExemptStateExam: z.boolean(),
        practiceDone: decimalNumberSchema,
        practiceRequired: decimalNumberSchema,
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

// The same conditions gate closing a course as completed, which the backend
// refuses while any of them is unmet.
export const getUnmetRequirementLabels = (
    requirements: CompletionCertificateState['requirements'],
): string[] =>
    requirements
        .filter((requirement) => !requirement.met)
        .map((requirement) => requirement.label);

// The certificate and closure blocks open once the backend reports practice done
// (the exam stage on); an issued certificate or a closed course keeps them open.
export const isCourseCompletionInView = (
    state: CompletionCertificateState | null,
    closedAt: Date | null,
): boolean =>
    state === null ||
    closedAt !== null ||
    state.certificate !== null ||
    state.requirements.some(
        (requirement) =>
            requirement.key === 'practice_completed' && requirement.met,
    );
