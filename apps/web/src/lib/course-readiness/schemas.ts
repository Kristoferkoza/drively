import { z } from 'zod';

import { PKK_DIGITS, isPkkNumberComplete } from '@/lib/pkk';
import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
} from '@/lib/schemas/transforms';

const courseReadinessItemStatusSchema = z.enum([
    'COMPLETED',
    'MISSING',
    'NOT_REQUIRED',
    // An automatic item with no data from the school yet is a different claim from
    // this-does-not-apply, so it gets its own status rather than NOT_REQUIRED.
    'NO_DATA',
]);

const courseReadinessStatusSchema = z.enum([
    'READY_FOR_PRACTICAL_EXAM',
    'MISSING_DOCUMENTS',
    'MISSING_LESSONS',
    'IN_PROGRESS',
]);

const courseDocumentTypeSchema = z.enum([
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

const courseReadinessItemSchema = z.object({
    key: z.string(),
    label: z.string(),
    description: z.string(),
    status: courseReadinessItemStatusSchema,
    required: z.boolean(),
    automatic: z.boolean(),
});

const courseDocumentAttachmentSchema = z.object({
    uuid: z.uuid(),
    url: z.string(),
    originalFilename: z.string(),
    contentType: z.string(),
    size: z.number().int().min(0),
    uploadedByName: z.string(),
    createdAt: dateTimeSchema,
});

// The same ceiling the backend enforces and the form promises, checked here so a
// scan too big for the server action is refused with a sentence rather than a 413.
export const MAX_COURSE_DOCUMENT_BYTES = 10 * 1024 * 1024;

const uploadedCourseDocumentFileSchema = z
    .custom<File>((value) => value instanceof File && value.size > 0, {
        error: 'Wybierz plik dokumentu.',
    })
    .refine((file) => file.size <= MAX_COURSE_DOCUMENT_BYTES, {
        error: 'Plik jest za duży. Maksymalny rozmiar to 10 MB.',
    });

export const courseDocumentUploadSchema = z.object({
    documentUuid: z.uuid(),
    file: uploadedCourseDocumentFileSchema,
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
    attachments: z.array(courseDocumentAttachmentSchema).default([]),
    latestAttachment: courseDocumentAttachmentSchema.nullable().default(null),
    // Populated only for MEDICAL_CERTIFICATE today; every other
    // type reads null rather than a fabricated date.
    validUntil: dateSchema.nullable(),
});

const courseReadinessManualSchema = z.object({
    pkkNumber: z.string(),
    pkkCompleted: z.boolean(),
    // Read as dates, sent as ticks: the office needs to see when the profile went
    // back, and the server decides the moment.
    pkkDownloadedAt: dateTimeSchema.nullable(),
    pkkReturnedAt: dateTimeSchema.nullable(),
    medicalCertificateCompleted: z.boolean(),
    // Read as a date, sent as a date string: the office types this one directly, so
    // the write side keeps the wire string the date-picker adapter produces.
    medicalCertificateValidUntil: dateSchema.nullable(),
    guardianConsentCompleted: z.boolean(),
    psychologicalCertificateCompleted: z.boolean(),
    theoryCompleted: z.boolean(),
    theoryPassedInWord: z.boolean(),
    firstAidCompleted: z.boolean(),
    internalExamRequired: z.boolean(),
    internalTheoryExamPassed: z.boolean(),
    internalPracticalExamPassed: z.boolean(),
});

export const courseReadinessUpdateSchema = courseReadinessManualSchema
    // The form ticks a box; the server writes the date. A client that sent the
    // timestamp could backdate the record the starostwo cares about, so the two
    // read-only dates leave the payload and two ticks take their place.
    .omit({
        pkkDownloadedAt: true,
        pkkReturnedAt: true,
        medicalCertificateValidUntil: true,
    })
    .extend({
        pkkDownloaded: z.boolean(),
        pkkReturned: z.boolean(),
        // Empty stays valid: the profile number often arrives after enrolment, and
        // refusing the form until then would stop the office recording the rest. A
        // half-typed number would find nothing in the register, so it is refused.
        pkkNumber: z
            .string()
            .trim()
            .refine(isPkkNumberComplete, {
                message: `Numer PKK ma ${PKK_DIGITS} cyfr. Zostaw pole puste, jeśli kursant jeszcze go nie ma.`,
            }),
        notes: z.string().trim(),
        // The date-picker adapter's wire format ("yyyy-MM-dd") or empty when
        // cleared; the empty case becomes null only once it reaches the API
        // layer, same as a vehicle's inspection date.
        medicalCertificateValidUntil: z.string().trim().optional(),
    });

const courseReadinessSchema = z.object({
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
export const rawCourseDocumentSchema = createRawSchema(courseDocumentSchema);

export type CourseReadiness = z.infer<typeof courseReadinessSchema>;
export type CourseReadinessUpdateInput = z.output<
    typeof courseReadinessUpdateSchema
>;
export type CourseReadinessItemStatus = z.infer<
    typeof courseReadinessItemStatusSchema
>;
export type CourseReadinessStatus = z.infer<typeof courseReadinessStatusSchema>;

export type CourseDocument = z.infer<typeof courseDocumentSchema>;
export type CourseDocumentStatus = z.infer<typeof courseDocumentStatusSchema>;
export type CourseDocumentType = z.infer<typeof courseDocumentTypeSchema>;
