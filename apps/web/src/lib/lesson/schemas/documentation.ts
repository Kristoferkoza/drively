import z from 'zod';

import { paginatedSchema } from '@/lib/pagination';
import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
    decimalNumberSchema,
    nullableDecimalNumberSchema,
} from '@/lib/schemas/transforms';

import { drivingLessonSchema } from '../schemas';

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

export const lessonDocumentationLessonSchema = drivingLessonSchema.pick({
    uuid: true,
    status: true,
    date: true,
    startTime: true,
    endTime: true,
    studentName: true,
    instructorName: true,
    vehicleName: true,
    category: true,
    schoolUuid: true,
    schoolName: true,
});

export const lessonOfficialEntrySchema = z.object({
    uuid: z.uuid(),
    status: lessonOfficialEntryStatusSchema,
    statusLabel: z.string().min(1),
    // Signed by either side or locked: changed only through an amendment.
    isFrozen: z.boolean(),
    // The learner's turn to sign; who may record it is in permissions.
    canConfirmStudentSignature: z.boolean(),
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
    canConfirmStudentSignature: z.boolean(),
    canLockOfficialEntry: z.boolean(),
    canExportOfficialEntry: z.boolean(),
    canCorrectOfficialEntry: z.boolean().default(false),
    canViewAuditLog: z.boolean(),
});

const lessonDocumentationSchema = z.object({
    lesson: lessonDocumentationLessonSchema,
    officialEntry: lessonOfficialEntrySchema.nullable(),
    teachingNote: lessonTeachingNoteSchema.nullable(),
    permissions: lessonDocumentationPermissionsSchema,
});

// Open on purpose: the panel only picks a badge colour and shows the backend's
// `actionLabel`, so a closed list would drop the whole log over one new action.
export const lessonDocumentationAuditActionSchema = z.preprocess(
    (value: unknown) =>
        typeof value === 'string' ? value.toLowerCase() : value,
    z.string().min(1),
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

const lessonDocumentationAuditLogResponseSchema = paginatedSchema(
    lessonDocumentationAuditLogItemSchema,
);

export const rawLessonDocumentationAuditLogResponseSchema = createRawSchema(
    lessonDocumentationAuditLogResponseSchema,
);

export const lessonOfficialEntryUpdatePayloadSchema = z.object({
    durationMinutes: optionalIntegerUpdateSchema(1, 600),
    practiceUnits: optionalDecimalUpdateSchema(0.25, 10),
    kilometers: nullableDecimalUpdateSchema(0, 1000).optional(),
    officialTopic: optionalTrimmedStringSchema(255),
    vehicleRegistrationSnapshot: optionalTrimmedStringSchema(32),
    instructorRecordNumberSnapshot: optionalTrimmedStringSchema(64),
    expectedUpdatedAt: z.iso.datetime({ offset: true }).optional(),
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
    expectedUpdatedAt: z.iso.datetime({ offset: true }).optional(),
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
    z
        .enum(['instructor_overdue', 'student_signature', 'manager_escalation'])
        .nullable(),
);

// Who the row waits for: the instructor until they sign, then the learner.
const lessonDocumentationWaitingOnSchema = z.preprocess(
    (value: unknown) =>
        typeof value === 'string' ? value.toLowerCase() : value,
    z.enum(['instructor', 'student']),
);

const lessonDocumentationOutstandingItemBaseSchema = z.object({
    lessonUuid: z.uuid(),
    // Lessons drawn from the hours balance have no enrollment record (s2).
    enrollmentUuid: z.uuid().nullable(),
    studentName: z.string().default(''),
    instructorName: z.string().default(''),
    lessonDate: dateSchema,
    endedAt: dateTimeSchema,
    status: lessonOfficialEntryStatusSchema,
    dueLevel: lessonDocumentationDueLevelSchema,
    waitingOn: lessonDocumentationWaitingOnSchema,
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
export type LessonOfficialEntry = z.infer<typeof lessonOfficialEntrySchema>;
export type LessonTeachingNote = z.infer<typeof lessonTeachingNoteSchema>;
export type LessonDocumentationPermissions = z.infer<
    typeof lessonDocumentationPermissionsSchema
>;
export type LessonDocumentation = z.infer<typeof lessonDocumentationSchema>;
export type LessonDocumentationAuditLogResponse = z.infer<
    typeof lessonDocumentationAuditLogResponseSchema
>;
export type LessonDocumentationUpdateInput = z.input<
    typeof lessonDocumentationUpdatePayloadSchema
>;
export type LessonOfficialEntrySignaturePayload = z.output<
    typeof lessonOfficialEntrySignaturePayloadSchema
>;
export type LessonDocumentationUpdatePayload = z.output<
    typeof lessonDocumentationUpdatePayloadSchema
>;
