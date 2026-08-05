import z from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
    timeSchema,
} from '@/lib/schemas/transforms';

import { workLessonStatusSchema } from './schemas';

const decimalNumberSchema = z.preprocess((value) => {
    if (typeof value === 'string' && value.trim() !== '') {
        return Number(value);
    }
    return value;
}, z.number());

const nullableDecimalNumberSchema = z.preprocess((value) => {
    if (value === '' || value == null) return null;
    if (typeof value === 'string') return Number(value);
    return value;
}, z.number().nullable());

const toOptionalNumber = (value: unknown): unknown => {
    if (value === '' || value == null) return undefined;
    if (typeof value === 'string') return Number(value.replace(',', '.'));
    return value;
};

const toNullableNumber = (value: unknown): unknown => {
    if (value === '' || value == null) return null;
    if (typeof value === 'string') return Number(value.replace(',', '.'));
    return value;
};

const optionalTrimmedStringSchema = (maxLength: number) =>
    z
        .string()
        .max(maxLength)
        .transform((value) => value.trim())
        .optional();

const optionalLongTextSchema = z
    .string()
    .max(5000)
    .transform((value) => value.trim())
    .optional();

const optionalIntegerUpdateSchema = (min: number, max: number) =>
    z.preprocess(
        toOptionalNumber,
        z.number().int().min(min).max(max).optional(),
    );

const optionalDecimalUpdateSchema = (min: number, max: number) =>
    z.preprocess(toOptionalNumber, z.number().min(min).max(max).optional());

const nullableDecimalUpdateSchema = (min: number, max: number) =>
    z.preprocess(toNullableNumber, z.number().min(min).max(max).nullable());

export const lessonOfficialEntryStatusSchema = z.preprocess(
    (value: unknown) =>
        typeof value === 'string' ? value.toLowerCase() : value,
    z.enum([
        'draft',
        'started',
        'completed',
        'signed',
        'locked',
        'corrected',
        'legacy_unverified',
    ]),
);

export const lessonTeachingNoteVisibilitySchema = z.preprocess(
    (value: unknown) =>
        typeof value === 'string' ? value.toLowerCase() : value,
    z.enum(['staff_only', 'visible_to_student', 'manager_only']),
);

export const lessonSignatureMethodSchema = z.preprocess(
    (value: unknown) =>
        typeof value === 'string' ? value.toLowerCase() : value,
    z.enum([
        'session_confirmation',
        'paper',
        'qualified_signature',
        'trusted_profile',
    ]),
);

const lessonDocumentationLessonSchema = z.object({
    uuid: z.uuid(),
    status: workLessonStatusSchema,
    date: dateSchema,
    startTime: timeSchema,
    endTime: timeSchema,
    studentName: z.string().min(1),
    instructorName: z.string().min(1),
    vehicleName: z.string().min(1),
    category: licenseCategoryCodeSchema,
    schoolUuid: z.uuid(),
    schoolName: z.string().min(1),
});

const lessonOfficialEntrySchema = z.object({
    uuid: z.uuid(),
    status: lessonOfficialEntryStatusSchema,
    statusLabel: z.string().min(1),
    lessonDate: dateSchema,
    startedAt: dateTimeSchema,
    endedAt: dateTimeSchema,
    durationMinutes: z.number().int().min(1),
    practiceUnits: decimalNumberSchema,
    kilometers: nullableDecimalNumberSchema,
    officialTopic: z.string().default(''),
    startLocation: z.string().default(''),
    studentNameSnapshot: z.string().default(''),
    categorySnapshot: z.string().default(''),
    vehicleRegistrationSnapshot: z.string().default(''),
    instructorNameSnapshot: z.string().default(''),
    instructorRecordNumberSnapshot: z.string().default(''),
    instructorSignedAt: dateTimeSchema.nullable().optional(),
    instructorSignatureMethod: z.string().default(''),
    studentSignedAt: dateTimeSchema.nullable().optional(),
    studentSignatureMethod: z.string().default(''),
    lockedAt: dateTimeSchema.nullable().optional(),
    lockedByName: z.string().default(''),
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
});

const lessonTeachingNoteSchema = z.object({
    uuid: z.uuid(),
    visibility: lessonTeachingNoteVisibilitySchema,
    visibilityLabel: z.string().min(1),
    programTopic: z.string().default(''),
    routeSummary: z.string().default(''),
    tasksPerformed: z.string().default(''),
    mistakes: z.string().default(''),
    instructorInterventions: z.string().default(''),
    progressRating: z.number().int().min(1).max(5).nullable().optional(),
    nextLessonPlan: z.string().default(''),
    privateNote: z.string().default(''),
    legacyCompletionNote: z.string().default(''),
    createdByName: z.string().default(''),
    updatedByName: z.string().default(''),
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
});

const lessonDocumentationPermissionsSchema = z.object({
    canViewTeachingNote: z.boolean(),
    canEditOfficialEntry: z.boolean(),
    canEditTeachingNote: z.boolean(),
    canSignOfficialEntry: z.boolean(),
    canLockOfficialEntry: z.boolean(),
    canExportOfficialEntry: z.boolean(),
    canCorrectOfficialEntry: z.boolean().default(false),
});

const lessonDocumentationSchema = z.object({
    lesson: lessonDocumentationLessonSchema,
    officialEntry: lessonOfficialEntrySchema.nullable(),
    teachingNote: lessonTeachingNoteSchema.nullable(),
    permissions: lessonDocumentationPermissionsSchema,
});

export const lessonDocumentationAuditActionSchema = z.preprocess(
    (value: unknown) =>
        typeof value === 'string' ? value.toLowerCase() : value,
    z.enum([
        'viewed',
        'official_entry_updated',
        'teaching_note_updated',
        'instructor_signed',
        'student_signature_confirmed',
        'locked',
        'amendment_requested',
        'amendment_approved',
        'amendment_rejected',
        'official_entry_exported',
    ]),
);

export const lessonDocumentationAuditMetadataSchema = z.preprocess(
    (value: unknown) => (value == null ? {} : value),
    z.record(z.string(), z.unknown()),
);

const lessonDocumentationAuditLogItemSchema = z.object({
    uuid: z.uuid(),
    action: lessonDocumentationAuditActionSchema,
    actionLabel: z.string().min(1),
    actorName: z.string().default(''),
    membershipPosition: z.string().default(''),
    metadata: lessonDocumentationAuditMetadataSchema.default({}),
    ipAddress: z.string().nullable().optional(),
    userAgent: z.string().default(''),
    createdAt: dateTimeSchema,
});

const lessonDocumentationAuditLogResponseSchema = z.object({
    items: z.array(lessonDocumentationAuditLogItemSchema),
    totalCount: z.number().int().min(0),
});

export const rawLessonDocumentationAuditLogResponseSchema = createRawSchema(
    lessonDocumentationAuditLogResponseSchema,
);

export const lessonEntryAmendmentStatusSchema = z.preprocess(
    (value: unknown) =>
        typeof value === 'string' ? value.toLowerCase() : value,
    z.enum(['pending', 'approved', 'rejected']),
);

// Not a closed list on this side (L26-HYG-07). The backend sends the correctable
// fields with the amendment list, as {fieldName: label}, precisely so the client
// keeps no second copy - and it validates the name on POST anyway. A local enum
// meant that a field added on the server made the whole list fail to parse, so
// the reader lost the corrections they already had over a field they had never
// asked for.
export const lessonEntryAmendmentFieldNameSchema = z.string().min(1);

const lessonEntryAmendmentSchema = z.object({
    uuid: z.uuid(),
    status: lessonEntryAmendmentStatusSchema,
    statusLabel: z.string().min(1),
    fieldName: lessonEntryAmendmentFieldNameSchema,
    fieldLabel: z.string().min(1),
    oldValueHash: z.string().min(1),
    newValue: z.string().min(1),
    reason: z.string().min(1),
    resolutionNote: z.string().default(''),
    requestedByName: z.string().default(''),
    resolvedByName: z.string().default(''),
    resolvedAt: dateTimeSchema.nullable().optional(),
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
});

const lessonEntryAmendmentListResponseSchema = z.object({
    items: z.array(lessonEntryAmendmentSchema),
    totalCount: z.number().int().min(0),
    // The correctable fields, as {fieldName: label}, and the same map the POST
    // validates against. The schema used to drop it and the form offered its own
    // hardcoded copy instead, so the panel could show a field the write would
    // refuse, or hide one the server had started accepting (L26-HYG-07).
    fields: z.record(z.string(), z.string()).default({}),
});

export const rawLessonEntryAmendmentSchema = createRawSchema(
    lessonEntryAmendmentSchema,
);

export const rawLessonEntryAmendmentListResponseSchema = createRawSchema(
    lessonEntryAmendmentListResponseSchema,
);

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

export const lessonEntryAmendmentResolutionPayloadSchema = z.object({
    resolutionNote: z
        .string()
        .max(2000)
        .transform((value) => value.trim())
        .optional(),
});

export const lessonEntryAmendmentCreatePayloadSchema = z.object({
    fieldName: lessonEntryAmendmentFieldNameSchema,
    newValue: z
        .string()
        .max(2000)
        .transform((value) => value.trim())
        .refine((value) => value.length > 0, {
            message: 'Podaj nową wartość korekty.',
        }),
    reason: z
        .string()
        .max(2000)
        .transform((value) => value.trim())
        .refine((value) => value.length > 0, {
            message: 'Podaj powód korekty.',
        }),
});

export const lessonOfficialEntryUpdatePayloadSchema = z.object({
    durationMinutes: optionalIntegerUpdateSchema(1, 600),
    practiceUnits: optionalDecimalUpdateSchema(0.25, 10),
    kilometers: nullableDecimalUpdateSchema(0, 1000).optional(),
    officialTopic: optionalTrimmedStringSchema(255),
    vehicleRegistrationSnapshot: optionalTrimmedStringSchema(32),
    instructorRecordNumberSnapshot: optionalTrimmedStringSchema(64),
});

export const lessonTeachingNoteUpdatePayloadSchema = z.object({
    visibility: lessonTeachingNoteVisibilitySchema.optional(),
    programTopic: optionalTrimmedStringSchema(255),
    routeSummary: optionalTrimmedStringSchema(500),
    tasksPerformed: optionalLongTextSchema,
    mistakes: optionalLongTextSchema,
    instructorInterventions: optionalLongTextSchema,
    progressRating: z
        .preprocess(toNullableNumber, z.number().int().min(1).max(5).nullable())
        .optional(),
    nextLessonPlan: optionalLongTextSchema,
    privateNote: optionalLongTextSchema,
});

export const lessonOfficialEntrySignaturePayloadSchema = z.object({
    signatureMethod: lessonSignatureMethodSchema.default(
        'session_confirmation',
    ),
});

export const lessonDocumentationUpdatePayloadSchema = z
    .object({
        officialEntry: lessonOfficialEntryUpdatePayloadSchema.optional(),
        teachingNote: lessonTeachingNoteUpdatePayloadSchema.optional(),
    })
    .refine((value) => value.officialEntry || value.teachingNote, {
        message: 'Przekaż wpis oficjalny albo notatkę instruktorską.',
    });

export const rawLessonDocumentationSchema = createRawSchema(
    lessonDocumentationSchema,
);

export const lessonDocumentationDueLevelSchema = z.preprocess(
    (value: unknown) =>
        typeof value === 'string' ? value.toLowerCase() : value,
    z.enum(['instructor_overdue', 'manager_escalation']).nullable(),
);

const lessonDocumentationOutstandingItemBaseSchema = z.object({
    lessonUuid: z.uuid(),
    // Lessons drawn from the hours balance have no enrollment record (L26-DOC-05 s2).
    enrollmentUuid: z.uuid().nullable(),
    studentName: z.string().default(''),
    instructorName: z.string().default(''),
    lessonDate: dateSchema,
    endedAt: dateTimeSchema,
    status: lessonOfficialEntryStatusSchema,
    dueLevel: lessonDocumentationDueLevelSchema,
});

export const lessonDocumentationOutstandingItemSchema = createRawSchema(
    lessonDocumentationOutstandingItemBaseSchema,
);

export const lessonDocumentationOutstandingListResponseSchema = z.object({
    count: z.number().int().min(0),
    results: z.array(lessonDocumentationOutstandingItemBaseSchema),
});

export const rawLessonDocumentationOutstandingListResponseSchema =
    createRawSchema(lessonDocumentationOutstandingListResponseSchema);

export type LessonDocumentationDueLevel = z.infer<
    typeof lessonDocumentationDueLevelSchema
>;
export type LessonDocumentationOutstandingItem = z.infer<
    typeof lessonDocumentationOutstandingItemSchema
>;
export type LessonDocumentationOutstandingListResponse = z.infer<
    typeof lessonDocumentationOutstandingListResponseSchema
>;

export type LessonOfficialEntryStatus = z.infer<
    typeof lessonOfficialEntryStatusSchema
>;
export type LessonTeachingNoteVisibility = z.infer<
    typeof lessonTeachingNoteVisibilitySchema
>;
export type LessonSignatureMethod = z.infer<typeof lessonSignatureMethodSchema>;
export type LessonDocumentationLesson = z.infer<
    typeof lessonDocumentationLessonSchema
>;
export type LessonOfficialEntry = z.infer<typeof lessonOfficialEntrySchema>;
export type LessonTeachingNote = z.infer<typeof lessonTeachingNoteSchema>;
export type LessonDocumentationPermissions = z.infer<
    typeof lessonDocumentationPermissionsSchema
>;
export type LessonDocumentation = z.infer<typeof lessonDocumentationSchema>;
export type LessonDocumentationAuditAction = z.infer<
    typeof lessonDocumentationAuditActionSchema
>;
export type LessonDocumentationAuditLogItem = z.infer<
    typeof lessonDocumentationAuditLogItemSchema
>;
export type LessonDocumentationAuditLogResponse = z.infer<
    typeof lessonDocumentationAuditLogResponseSchema
>;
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
export type LessonEntryAmendmentStatus = z.infer<
    typeof lessonEntryAmendmentStatusSchema
>;
export type LessonEntryAmendmentFieldName = z.infer<
    typeof lessonEntryAmendmentFieldNameSchema
>;
export type LessonEntryAmendment = z.infer<typeof lessonEntryAmendmentSchema>;
export type LessonEntryAmendmentListResponse = z.infer<
    typeof lessonEntryAmendmentListResponseSchema
>;
export type LessonEntryAmendmentResolutionInput = z.input<
    typeof lessonEntryAmendmentResolutionPayloadSchema
>;
export type LessonEntryAmendmentResolutionPayload = z.output<
    typeof lessonEntryAmendmentResolutionPayloadSchema
>;
export type LessonEntryAmendmentCreateInput = z.input<
    typeof lessonEntryAmendmentCreatePayloadSchema
>;
export type LessonEntryAmendmentCreatePayload = z.output<
    typeof lessonEntryAmendmentCreatePayloadSchema
>;
export type LessonOfficialEntryUpdatePayload = z.output<
    typeof lessonOfficialEntryUpdatePayloadSchema
>;
export type LessonTeachingNoteUpdatePayload = z.output<
    typeof lessonTeachingNoteUpdatePayloadSchema
>;
export type LessonDocumentationUpdateInput = z.input<
    typeof lessonDocumentationUpdatePayloadSchema
>;
export type LessonOfficialEntrySignatureInput = z.input<
    typeof lessonOfficialEntrySignaturePayloadSchema
>;
export type LessonOfficialEntrySignaturePayload = z.output<
    typeof lessonOfficialEntrySignaturePayloadSchema
>;
export type LessonDocumentationUpdatePayload = z.output<
    typeof lessonDocumentationUpdatePayloadSchema
>;
