import { z } from 'zod';

import type { CourseExamStatus } from '@/lib/course-exams/schemas';
import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

// The internal exam sheet, what was examined, how it went, and who
// signed it. §§ 13 and 20-21 of the training regulation.
const internalExamSheetSchema = z.object({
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
    examinerAssigned: z.boolean(),
    examinerSignedAt: dateTimeSchema.nullable(),
    studentSignedAt: dateTimeSchema.nullable(),
});

export const rawInternalExamSheetSchema = createRawSchema(
    internalExamSheetSchema,
);

export type InternalExamSheet = z.output<typeof internalExamSheetSchema>;

export const EXAM_SHEET_TYPE_LABELS: Record<string, string> = {
    THEORY: 'teoretyczny',
    PRACTICAL: 'praktyczny',
};

// The sheet's "Wynik" line: a status that is not an outcome says the result is missing.
export const EXAM_SHEET_RESULT_LABELS: Record<CourseExamStatus, string> = {
    SCHEDULED: 'jeszcze brak',
    PASSED: 'Zdany',
    FAILED: 'Niezdany',
    CANCELLED: 'brak, egzamin odwołany',
};
