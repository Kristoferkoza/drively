import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

export const courseReadinessItemStatusSchema = z.enum([
    'COMPLETED',
    'MISSING',
    'NOT_REQUIRED',
]);

export const courseReadinessStatusSchema = z.enum([
    'READY_FOR_PRACTICAL_EXAM',
    'MISSING_DOCUMENTS',
    'MISSING_LESSONS',
    'IN_PROGRESS',
]);

export const courseDocumentTypeSchema = z.enum([
    'PKK',
    'MEDICAL_CERTIFICATE',
    'GUARDIAN_CONSENT',
    'PSYCHOLOGICAL_CERTIFICATE',
    'OTHER',
]);

export const courseDocumentStatusSchema = z.enum([
    'MISSING',
    'RECEIVED',
    'NEEDS_CORRECTION',
    'ACCEPTED',
    'PENDING',
    'REJECTED',
]);

export const courseReadinessItemSchema = z.object({
    key: z.string(),
    label: z.string(),
    description: z.string(),
    status: courseReadinessItemStatusSchema,
    required: z.boolean(),
    automatic: z.boolean(),
});

export const courseDocumentSchema = z.object({
    uuid: z.uuid(),
    type: courseDocumentTypeSchema,
    typeLabel: z.string(),
    typeDescription: z.string(),
    status: courseDocumentStatusSchema,
    required: z.boolean(),
    documentNumber: z.string(),
    note: z.string(),
    verifiedAt: dateTimeSchema.nullable(),
    verifiedByName: z.string(),
});

export const courseReadinessManualSchema = z.object({
    pkkNumber: z.string(),
    pkkCompleted: z.boolean(),
    medicalCertificateCompleted: z.boolean(),
    guardianConsentCompleted: z.boolean(),
    psychologicalCertificateCompleted: z.boolean(),
    theoryCompleted: z.boolean(),
    theoryPassedInWord: z.boolean(),
    firstAidCompleted: z.boolean(),
    internalExamRequired: z.boolean(),
    internalTheoryExamPassed: z.boolean(),
    internalPracticalExamPassed: z.boolean(),
});

export const courseReadinessSchema = z.object({
    status: courseReadinessStatusSchema,
    badgeLabel: z.string(),
    theoryExamReady: z.boolean(),
    practicalExamReady: z.boolean(),
    guardianConsentRequired: z.boolean(),
    psychologicalCertificateRequired: z.boolean(),
    pkkNumber: z.string(),
    notes: z.string(),
    updatedAt: dateTimeSchema.nullable(),
    items: z.array(courseReadinessItemSchema),
    documents: z.array(courseDocumentSchema),
    manual: courseReadinessManualSchema,
});

export const rawCourseReadinessSchema = createRawSchema(courseReadinessSchema);

export type CourseReadiness = z.infer<typeof courseReadinessSchema>;
export type CourseReadinessItemStatus = z.infer<
    typeof courseReadinessItemStatusSchema
>;
export type CourseReadinessStatus = z.infer<typeof courseReadinessStatusSchema>;

export type CourseDocument = z.infer<typeof courseDocumentSchema>;
export type CourseDocumentStatus = z.infer<typeof courseDocumentStatusSchema>;
export type CourseDocumentType = z.infer<typeof courseDocumentTypeSchema>;
