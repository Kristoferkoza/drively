import { z } from 'zod';

import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
    schoolSlugSchema,
} from '@/lib/schemas/transforms';

import {
    addScheduledAtPartIssues,
    buildScheduledAt,
    optionalExamDateSchema,
    optionalExamTimeSchema,
} from './scheduledAtParts';

const courseExamKindSchema = z.enum(['INTERNAL', 'STATE']);
const courseExamTypeSchema = z.enum(['THEORY', 'PRACTICAL']);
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
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
});

// L26-EGZ-02: who may be named the examiner, offered to the exam form's
// "Egzaminator" picker (QA-WEB-062).
const courseExamExaminerOptionSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
});

const courseExamListResponseSchema = z.object({
    items: z.array(courseExamSchema),
    totalCount: z.number().int().min(0),
    scheduledCount: z.number().int().min(0),
    passedCount: z.number().int().min(0),
    failedCount: z.number().int().min(0),
    upcomingCount: z.number().int().min(0),
});

export const courseExamWriteSchema = z
    .object({
        schoolSlug: schoolSlugSchema.optional(),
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
        examinerUuid: z.uuid().or(z.literal('')).optional(),
        courseScope: z.string().max(2000).optional(),
        // QA-WEB-068: the exam's own `updatedAt` at the moment the form was
        // opened, echoed back so the backend can tell this write apart from one
        // made against a row that has since changed. Kept as the raw ISO
        // string (not transformed to `Date`, unlike `courseExamSchema.updatedAt`
        // above) so it round-trips through the hidden form field unchanged
        // instead of losing precision to a reformat.
        expectedUpdatedAt: z.iso.datetime({ offset: true }).optional(),
    })
    .superRefine((value, ctx) => {
        addScheduledAtPartIssues(value, ctx);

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

export const rawCourseExamSchema = createRawSchema(courseExamSchema);
export const rawCourseExamListResponseSchema = createRawSchema(
    courseExamListResponseSchema,
);
export const rawCourseExamExaminerOptionsResponseSchema = createRawSchema(
    z.array(courseExamExaminerOptionSchema),
);

export type CourseExam = z.output<typeof courseExamSchema>;
export type CourseExamKind = z.output<typeof courseExamKindSchema>;
export type CourseExamType = z.output<typeof courseExamTypeSchema>;
export type CourseExamStatus = z.output<typeof courseExamStatusSchema>;
export type CourseExamExaminerOption = z.output<
    typeof courseExamExaminerOptionSchema
>;
export type CourseExamListResponse = z.output<
    typeof courseExamListResponseSchema
>;
export type CourseExamWriteInput = z.output<typeof courseExamWriteSchema>;
