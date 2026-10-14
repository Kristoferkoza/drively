import { z } from 'zod';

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

// The four states a learner and the office read; `status` keeps the six the
// office handles documents with.
const courseDocumentStateSchema = z.enum([
    'MISSING',
    'DELIVERED',
    'NEEDS_CORRECTION',
    'ACCEPTED',
]);

const courseReadinessItemSchema = z.object({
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
    state: courseDocumentStateSchema,
    required: z.boolean(),
    documentNumber: z.string(),
    note: z.string(),
    verifiedAt: dateTimeSchema.nullable(),
    verifiedByName: z.string(),
    // When the school last moved this row. For paperwork it has recorded but not
    // judged, that is when it arrived, which is what the waiting view counts from.
    updatedAt: dateTimeSchema,
    // Populated only for MEDICAL_CERTIFICATE today; every other
    // type reads null rather than a fabricated date.
    validUntil: dateSchema.nullable(),
});

const courseReadinessManualSchema = z.object({
    pkkNumber: z.string(),
    // Read as dates, sent as ticks: the office needs to see when the profile went
    // back, and the server decides the moment.
    pkkDownloadedAt: dateTimeSchema.nullable(),
    pkkReturnedAt: dateTimeSchema.nullable(),
    // The ticks record this school's own borrow, so none are offered while
    // another school holds the profile.
    pkkHeldByAnotherSchool: z.boolean(),
    // Read as a date, sent as a date string: the office types this one directly, so
    // the write side keeps the wire string the date-picker adapter produces.
    medicalCertificateValidUntil: dateSchema.nullable(),
    theoryCompleted: z.boolean(),
    theoryPassedInWord: z.boolean(),
    firstAidCompleted: z.boolean(),
    internalExamRequired: z.boolean(),
    internalTheoryExamPassed: z.boolean(),
    internalPracticalExamPassed: z.boolean(),
});

export const courseReadinessUpdateSchema = courseReadinessManualSchema
    // The form ticks a box and the server writes the date, so a client cannot backdate what
    // the starostwo reads. The PKK number is recorded on the document, not here.
    .omit({
        pkkNumber: true,
        pkkDownloadedAt: true,
        pkkReturnedAt: true,
        pkkHeldByAnotherSchool: true,
        medicalCertificateValidUntil: true,
    })
    .extend({
        // Absent only while another school holds the profile; the server then
        // leaves it alone, where a false would read as "not collected".
        pkkDownloaded: z.boolean().optional(),
        pkkReturned: z.boolean().optional(),
        notes: z.string().trim(),
        // The date-picker adapter's wire format ("yyyy-MM-dd") or empty when
        // cleared; the empty case becomes null only once it reaches the API
        // layer, same as a vehicle's inspection date.
        medicalCertificateValidUntil: z.string().trim().optional(),
    });

// The read's `updatedAt` the form was rendered from, '' before the row existed. It
// rides a hidden input outside the form schema, so a refreshed read moves it in place.
export const courseReadinessWriteSchema = courseReadinessUpdateSchema.extend({
    expectedUpdatedAt: z.string(),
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
    typeof courseReadinessWriteSchema
>;
export type CourseReadinessItemStatus = z.infer<
    typeof courseReadinessItemStatusSchema
>;
export type CourseReadinessStatus = z.infer<typeof courseReadinessStatusSchema>;

export type CourseDocument = z.infer<typeof courseDocumentSchema>;
export type CourseDocumentStatus = z.infer<typeof courseDocumentStatusSchema>;
export type CourseDocumentState = z.infer<typeof courseDocumentStateSchema>;
export type CourseDocumentType = z.infer<typeof courseDocumentTypeSchema>;
