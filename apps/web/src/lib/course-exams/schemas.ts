import { z } from 'zod';

import { paginatedSchema } from '@/lib/pagination';
import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
    schoolSlugSchema,
} from '@/lib/schemas/transforms';

import {
    buildScheduledAt,
    examDateSchema,
    examTimeSchema,
} from './scheduled-at-parts';

const courseExamKindSchema = z.enum(['INTERNAL', 'STATE']);
export const courseExamTypeSchema = z.enum(['THEORY', 'PRACTICAL']);
const courseExamStatusSchema = z.enum([
    'SCHEDULED',
    'PASSED',
    'FAILED',
    'CANCELLED',
]);

const optionalTheoryPointsSchema = z.preprocess((value) => {
    if (value === null || value === undefined || value === '') return null;
    return value;
}, z.coerce.number().int().min(0).max(74).nullable().optional());

const optionalPracticePassedSchema = z.preprocess((value) => {
    if (value === null || value === undefined || value === '') return null;
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
}, z.boolean().nullable().optional());

export const courseExamSchema = z.object({
    uuid: z.uuid(),
    enrollmentUuid: z.uuid(),
    studentName: z.string(),
    studentEmail: z.email(),
    category: z.string(),
    courseLabel: z.string(),
    startedAt: dateSchema,
    examKind: courseExamKindSchema,
    examType: courseExamTypeSchema,
    label: z.string(),
    status: courseExamStatusSchema,
    scheduledAt: dateTimeSchema.nullable(),
    theoryPoints: z.number().int().min(0).max(74).nullable(),
    practicePassed: z.boolean().nullable(),
    resultNote: z.string(),
    examinerUuid: z.uuid().nullable(),
    examinerName: z.string(),
    courseScope: z.string(),
    // The backend's term rule: a result is accepted only once the exam has taken place.
    canRecordResult: z.boolean(),
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
});

// Who may be named the examiner, offered to the exam form's
// "Egzaminator" picker.
const courseExamExaminerOptionSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
});

const courseExamListResponseSchema = paginatedSchema(courseExamSchema).extend({
    scheduledCount: z.number().int().min(0),
    passedCount: z.number().int().min(0),
    failedCount: z.number().int().min(0),
    toSettleCount: z.number().int().min(0),
});

export const courseExamWriteSchema = z
    .object({
        schoolSlug: schoolSlugSchema.optional(),
        examUuid: z.uuid().optional(),
        enrollmentUuid: z.uuid({ error: 'Wybierz kursanta.' }).optional(),
        examKind: courseExamKindSchema.refine((value) => value === 'INTERNAL', {
            error: 'Panel szkoły obsługuje tylko egzaminy wewnętrzne.',
        }),
        examType: courseExamTypeSchema,
        status: courseExamStatusSchema,
        scheduledDate: examDateSchema,
        scheduledTime: examTimeSchema,
        theoryPoints: optionalTheoryPointsSchema,
        practicePassed: optionalPracticePassedSchema,
        resultNote: z.string().max(1000).optional(),
        examinerUuid: z.uuid({ error: 'Wybierz egzaminatora.' }),
        courseScope: z.string().max(2000).optional(),
        // The exam's `updatedAt` when the form opened, echoed back so the backend
        // can tell this write from one against a changed row. Kept as the raw ISO
        // string so it round-trips the hidden field without losing precision.
        expectedUpdatedAt: z.iso.datetime({ offset: true }).optional(),
    })
    .superRefine((value, ctx) => {
        if (!value.examUuid && !value.enrollmentUuid) {
            ctx.addIssue({
                code: 'custom',
                path: ['enrollmentUuid'],
                message: 'Wybierz kursanta.',
            });
        }

        if (
            value.examType === 'PRACTICAL' &&
            value.theoryPoints !== null &&
            value.theoryPoints !== undefined
        ) {
            ctx.addIssue({
                code: 'custom',
                path: ['theoryPoints'],
                message: 'Punkty można uzupełnić tylko dla teorii.',
            });
        }

        if (
            value.examType === 'THEORY' &&
            value.practicePassed !== null &&
            value.practicePassed !== undefined
        ) {
            ctx.addIssue({
                code: 'custom',
                path: ['practicePassed'],
                message: 'Wynik praktyki można uzupełnić tylko dla praktyki.',
            });
        }
    })
    .transform(({ scheduledDate, scheduledTime, ...value }) => ({
        ...value,
        scheduledAt: buildScheduledAt(scheduledDate, scheduledTime),
    }));

// The exam dialog's own picker: every active learner of the school, with just
// what the label needs. A page of the roster would hide everyone past its size.
const courseExamStudentOptionSchema = z.object({
    uuid: z.uuid(),
    fullName: z.string(),
    category: z.string(),
    startedAt: dateSchema,
});

export const rawCourseExamSchema = createRawSchema(courseExamSchema);
export const rawCourseExamListResponseSchema = createRawSchema(
    courseExamListResponseSchema,
);
export const rawCourseExamExaminerOptionsResponseSchema = createRawSchema(
    z.array(courseExamExaminerOptionSchema),
);
export const rawCourseExamStudentOptionsResponseSchema = createRawSchema(
    z.array(courseExamStudentOptionSchema),
);

export type CourseExam = z.output<typeof courseExamSchema>;
export type CourseExamKind = z.output<typeof courseExamKindSchema>;
export type CourseExamType = z.output<typeof courseExamTypeSchema>;
export type CourseExamStatus = z.output<typeof courseExamStatusSchema>;
export type CourseExamExaminerOption = z.output<
    typeof courseExamExaminerOptionSchema
>;
export type CourseExamStudentOption = z.output<
    typeof courseExamStudentOptionSchema
>;
export type CourseExamListResponse = z.output<
    typeof courseExamListResponseSchema
>;
export type CourseExamWriteInput = z.output<typeof courseExamWriteSchema>;
