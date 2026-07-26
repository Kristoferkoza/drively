import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

// L26-EGZ-02: the internal exam sheet — what was examined, how it went, and who
// signed it. §§ 13 and 20-21 of the training regulation.
export const internalExamSheetSchema = z.object({
    uuid: z.string(),
    type: z.string(),
    status: z.string(),
    scheduledAt: dateTimeSchema.nullable(),
    theoryPoints: z.number().nullable(),
    practicePassed: z.boolean().nullable(),
    courseScope: z.string(),
    remarks: z.string(),
    resultNote: z.string(),
    studentName: z.string(),
    category: z.string(),
    schoolName: z.string(),
    examinerName: z.string(),
    examinerSignedAt: dateTimeSchema.nullable(),
    studentSignedAt: dateTimeSchema.nullable(),
});

export const rawInternalExamSheetSchema = createRawSchema(
    internalExamSheetSchema,
);

export type InternalExamSheet = z.infer<typeof internalExamSheetSchema>;

export const EXAM_SHEET_STATUS_LABELS: Record<string, string> = {
    SCHEDULED: 'Zaplanowany',
    PASSED: 'Zdany',
    FAILED: 'Niezdany',
    CANCELLED: 'Odwołany',
};

export const EXAM_SHEET_TYPE_LABELS: Record<string, string> = {
    THEORY: 'teoretyczny',
    PRACTICAL: 'praktyczny',
};
