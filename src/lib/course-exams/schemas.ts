import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

export const courseExamKindSchema = z.enum(['INTERNAL', 'STATE']);
export const courseExamTypeSchema = z.enum(['THEORY', 'PRACTICAL']);
export const courseExamStatusSchema = z.enum([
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

const DATE_PART_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PART_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const isDatePartValid = (value: string): boolean => {
    if (!DATE_PART_PATTERN.test(value)) return false;

    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);

    return (
        date.getFullYear() === year &&
        date.getMonth() === month - 1 &&
        date.getDate() === day
    );
};

const optionalExamDateSchema = z.preprocess(
    (value) => (value === null || value === undefined ? '' : value),
    z
        .string()
        .trim()
        .refine((value) => value === '' || isDatePartValid(value), {
            error: 'Podaj poprawną datę egzaminu.',
        }),
);

const optionalExamTimeSchema = z.preprocess(
    (value) => (value === null || value === undefined ? '' : value),
    z
        .string()
        .trim()
        .refine((value) => value === '' || TIME_PART_PATTERN.test(value), {
            error: 'Podaj poprawną godzinę egzaminu.',
        }),
);

export const courseExamSchema = z.object({
    uuid: z.uuid(),
    enrollmentUuid: z.uuid(),
    studentName: z.string(),
    studentEmail: z.email(),
    category: z.string(),
    courseLabel: z.string(),
    examKind: courseExamKindSchema,
    examType: courseExamTypeSchema,
    label: z.string(),
    status: courseExamStatusSchema,
    scheduledAt: dateTimeSchema.nullable(),
    theoryPoints: z.number().int().min(0).max(74).nullable(),
    practicePassed: z.boolean().nullable(),
    resultNote: z.string(),
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
});

export const courseExamListResponseSchema = z.object({
    items: z.array(courseExamSchema),
    totalCount: z.number().int().min(0),
    scheduledCount: z.number().int().min(0),
    passedCount: z.number().int().min(0),
    failedCount: z.number().int().min(0),
    upcomingCount: z.number().int().min(0),
});

export const courseExamWriteSchema = z
    .object({
        schoolUuid: z.uuid().optional(),
        examUuid: z.uuid().optional(),
        enrollmentUuid: z.uuid().optional(),
        examKind: courseExamKindSchema.refine((value) => value === 'INTERNAL', {
            error: 'Panel szkoły obsługuje tylko egzaminy wewnętrzne.',
        }),
        examType: courseExamTypeSchema,
        status: courseExamStatusSchema,
        scheduledDate: optionalExamDateSchema,
        scheduledTime: optionalExamTimeSchema,
        theoryPoints: optionalTheoryPointsSchema,
        practicePassed: optionalPracticePassedSchema,
        resultNote: z.string().max(1000).optional(),
    })
    .superRefine((value, ctx) => {
        if (value.scheduledDate && !value.scheduledTime) {
            ctx.addIssue({
                code: 'custom',
                path: ['scheduledTime'],
                message: 'Podaj godzinę egzaminu.',
            });
        }

        if (!value.scheduledDate && value.scheduledTime) {
            ctx.addIssue({
                code: 'custom',
                path: ['scheduledDate'],
                message: 'Podaj datę egzaminu.',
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
        scheduledAt:
            scheduledDate && scheduledTime
                ? `${scheduledDate}T${scheduledTime}`
                : '',
    }));

export const rawCourseExamSchema = createRawSchema(courseExamSchema);
export const rawCourseExamListResponseSchema = createRawSchema(
    courseExamListResponseSchema,
);
export const rawCourseExamsSchema = createRawSchema(z.array(courseExamSchema));

export type CourseExam = z.output<typeof courseExamSchema>;
export type CourseExamKind = z.output<typeof courseExamKindSchema>;
export type CourseExamType = z.output<typeof courseExamTypeSchema>;
export type CourseExamStatus = z.output<typeof courseExamStatusSchema>;
export type CourseExamListResponse = z.output<
    typeof courseExamListResponseSchema
>;
export type CourseExamWriteInput = z.output<typeof courseExamWriteSchema>;
