import z from 'zod';

import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
    decimalNumberSchema,
    nullableDecimalNumberSchema,
} from '@/lib/schemas/transforms';

import {
    lessonDocumentationLessonSchema,
    lessonOfficialEntrySchema,
} from './documentation';
import { lessonEntryAmendmentSchema } from './documentation-amendments';

const lessonDocumentationExportSchoolSchema = z.object({
    uuid: z.uuid(),
    name: z.string().min(1),
    city: z.string().default(''),
    street: z.string().default(''),
    postalCode: z.string().default(''),
    registryNumber: z.string().default(''),
    registryAuthority: z.string().default(''),
});

const lessonDocumentationExportCourseSchema = z.object({
    enrollmentUuid: z.uuid().nullable(),
    courseLabel: z.string().default(''),
    category: z.string().default(''),
    startedAt: dateSchema.nullable(),
    practiceDone: nullableDecimalNumberSchema,
    practiceRequired: nullableDecimalNumberSchema,
});

const lessonDocumentationExportSignaturesSchema = z.object({
    instructorSignedAt: dateTimeSchema.nullable(),
    instructorSignatureMethod: z.string().default(''),
    studentSignedAt: dateTimeSchema.nullable(),
    studentSignatureMethod: z.string().default(''),
    lockedAt: dateTimeSchema.nullable(),
    lockedByName: z.string().default(''),
});

const lessonDocumentationExportAuditMetadataSchema = z.object({
    containsTeachingNotes: z.boolean(),
    containsPrivateNotes: z.boolean(),
    amendmentCount: z.number().int().min(0),
    source: z.string().default(''),
});

const lessonDocumentationExportPayloadSchema = z.object({
    generatedAt: dateTimeSchema,
    exportedByName: z.string().default(''),
    exportFormat: z.enum(['print_payload']),
    school: lessonDocumentationExportSchoolSchema,
    course: lessonDocumentationExportCourseSchema,
    lesson: lessonDocumentationLessonSchema,
    officialEntry: lessonOfficialEntrySchema,
    signatures: lessonDocumentationExportSignaturesSchema,
    amendments: z.array(lessonEntryAmendmentSchema),
    auditMetadata: lessonDocumentationExportAuditMetadataSchema,
});

export const rawLessonDocumentationExportPayloadSchema = createRawSchema(
    lessonDocumentationExportPayloadSchema,
);

const enrollmentDocumentationCardCourseSchema =
    lessonDocumentationExportCourseSchema.extend({
        studentName: z.string().default(''),
    });

const enrollmentDocumentationCardTotalsSchema = z.object({
    entryCount: z.number().int().min(0),
    totalDurationMinutes: z.number().int().min(0),
    totalPracticeUnits: decimalNumberSchema,
    totalKilometers: nullableDecimalNumberSchema,
    practiceHoursReconciled: z.boolean(),
});

const enrollmentDocumentationCompletenessStatusSchema = z.preprocess(
    (value: unknown) =>
        typeof value === 'string' ? value.toLowerCase() : value,
    z.enum(['ready', 'warning', 'blocked']),
);

const enrollmentDocumentationCompletenessIssueSchema = z.object({
    code: z.string().min(1),
    severity: z.string().min(1),
    recordType: z.string().default(''),
    recordId: z.string().default(''),
    // The lesson a gap belongs to, empty for the school and the course; the
    // detail is the gap alone and the message the two together.
    subject: z.string().default(''),
    detail: z.string().default(''),
    message: z.string().min(1),
});

const enrollmentDocumentationCompletenessSchema = z.object({
    status: enrollmentDocumentationCompletenessStatusSchema,
    issues: z.array(enrollmentDocumentationCompletenessIssueSchema),
});

const enrollmentDocumentationCardResponseSchema = z.object({
    school: lessonDocumentationExportSchoolSchema,
    course: enrollmentDocumentationCardCourseSchema,
    items: z.array(lessonOfficialEntrySchema),
    totals: enrollmentDocumentationCardTotalsSchema,
    completeness: enrollmentDocumentationCompletenessSchema,
});

export const rawEnrollmentDocumentationCardResponseSchema = createRawSchema(
    enrollmentDocumentationCardResponseSchema,
);

export type LessonDocumentationExportPayload = z.infer<
    typeof lessonDocumentationExportPayloadSchema
>;

export type EnrollmentDocumentationCompletenessStatus = z.infer<
    typeof enrollmentDocumentationCompletenessStatusSchema
>;

export type EnrollmentDocumentationCompletenessIssue = z.infer<
    typeof enrollmentDocumentationCompletenessIssueSchema
>;

export type EnrollmentDocumentationCardResponse = z.infer<
    typeof enrollmentDocumentationCardResponseSchema
>;
