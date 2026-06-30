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

export const lessonDocumentationLessonSchema = z.object({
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

export const lessonOfficialEntrySchema = z.object({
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

export const lessonTeachingNoteSchema = z.object({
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

export const lessonDocumentationPermissionsSchema = z.object({
    canViewTeachingNote: z.boolean(),
    canEditOfficialEntry: z.boolean(),
    canEditTeachingNote: z.boolean(),
    canSignOfficialEntry: z.boolean(),
    canExportOfficialEntry: z.boolean(),
});

export const lessonDocumentationSchema = z.object({
    lesson: lessonDocumentationLessonSchema,
    officialEntry: lessonOfficialEntrySchema.nullable(),
    teachingNote: lessonTeachingNoteSchema.nullable(),
    permissions: lessonDocumentationPermissionsSchema,
});

export const rawLessonDocumentationSchema = createRawSchema(
    lessonDocumentationSchema,
);

export type LessonOfficialEntryStatus = z.infer<
    typeof lessonOfficialEntryStatusSchema
>;
export type LessonTeachingNoteVisibility = z.infer<
    typeof lessonTeachingNoteVisibilitySchema
>;
export type LessonDocumentationLesson = z.infer<
    typeof lessonDocumentationLessonSchema
>;
export type LessonOfficialEntry = z.infer<typeof lessonOfficialEntrySchema>;
export type LessonTeachingNote = z.infer<typeof lessonTeachingNoteSchema>;
export type LessonDocumentationPermissions = z.infer<
    typeof lessonDocumentationPermissionsSchema
>;
export type LessonDocumentation = z.infer<typeof lessonDocumentationSchema>;
