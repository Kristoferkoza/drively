import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';
import { withListLimit } from '@/lib/listPage';

const lessonSchema = z.object({
    uuid: z.string(),
    status: z.string(),
    date: z.string(),
    startTime: z.string(),
    endTime: z.string(),
    studentName: z.string(),
    instructorName: z.string(),
    vehicleName: z.string(),
    category: z.string(),
});

// The official entry is the legal record (załącznik nr 5). Snapshots are taken
// by the backend at completion and are read-only here: the point of a snapshot
// is that it does not follow later edits to the vehicle or the membership.
const officialEntrySchema = z.object({
    uuid: z.string(),
    status: z.string(),
    statusLabel: z.string(),
    lessonDate: z.string().nullable(),
    durationMinutes: z.number().int().nullable(),
    practiceUnits: z.union([z.number(), z.string()]).nullable(),
    kilometers: z.union([z.number(), z.string()]).nullable(),
    officialTopic: z.string().default(''),
    startLocation: z.string().default(''),
    studentNameSnapshot: z.string().default(''),
    categorySnapshot: z.string().default(''),
    vehicleRegistrationSnapshot: z.string().default(''),
    instructorNameSnapshot: z.string().default(''),
    instructorRecordNumberSnapshot: z.string().default(''),
    startedAt: z.string().nullable(),
    endedAt: z.string().nullable(),
    instructorSignedAt: z.string().nullable(),
    studentSignedAt: z.string().nullable(),
    lockedAt: z.string().nullable(),
    lockedByName: z.string().default(''),
    // The learner's turn to sign; who may record it is in permissions.
    canConfirmStudentSignature: z.boolean(),
});

const permissionsSchema = z.object({
    canSignOfficialEntry: z.boolean(),
    canConfirmStudentSignature: z.boolean(),
    canLockOfficialEntry: z.boolean(),
    canCorrectOfficialEntry: z.boolean().default(false),
});

const documentationSchema = z.object({
    lesson: lessonSchema,
    officialEntry: officialEntrySchema.nullable(),
    permissions: permissionsSchema,
});

export type LessonDocumentation = z.infer<typeof documentationSchema>;
export type LessonOfficialEntry = z.infer<typeof officialEntrySchema>;

// The one contract in this app answering in snake_case and wrapping itself in
// `{count, results}`. Mirrored rather than renamed, because a schema that quietly
// translates stops matching the day somebody reads endpoint and screen side by side.
export const outstandingDocumentationSchema = z.object({
    lesson_uuid: z.string(),
    student_name: z.string(),
    instructor_name: z.string(),
    lesson_date: z.string(),
    ended_at: z.string(),
    status: z.string(),
    due_level: z
        .enum(['INSTRUCTOR_OVERDUE', 'STUDENT_SIGNATURE', 'MANAGER_ESCALATION'])
        .nullable()
        .default(null),
});

export type OutstandingDocumentation = z.infer<
    typeof outstandingDocumentationSchema
>;

const outstandingDocumentationResponseSchema = z.object({
    count: z.number().int(),
    results: z.array(outstandingDocumentationSchema),
});

export type OutstandingDocumentationResponse = z.infer<
    typeof outstandingDocumentationResponseSchema
>;

// `OVERDUE` is a list filter, not a level an entry carries: everything the work
// day counts as "po terminie", so the filter's count matches the entry's.
export type OutstandingDueFilter =
    'OVERDUE' | 'INSTRUCTOR_OVERDUE' | 'MANAGER_ESCALATION';

export function buildOutstandingDocumentationPath(
    schoolUuid: string,
    dueLevel?: OutstandingDueFilter | null,
): string {
    const path = withListLimit(
        `/api/v1/schools/memberships/${schoolUuid}/lessons/documentation/outstanding/`,
    );
    return dueLevel ? `${path}&dueLevel=${dueLevel}` : path;
}

export function fetchOutstandingDocumentation(
    schoolUuid: string,
    dueLevel?: OutstandingDueFilter | null,
): Promise<OutstandingDocumentationResponse> {
    return fetchValidated(
        outstandingDocumentationResponseSchema,
        buildOutstandingDocumentationPath(schoolUuid, dueLevel),
    );
}

const base = (schoolUuid: string, lessonUuid: string) =>
    `/api/v1/schools/memberships/${schoolUuid}/lessons/${lessonUuid}/documentation/`;

export function fetchLessonDocumentation(
    schoolUuid: string,
    lessonUuid: string,
): Promise<LessonDocumentation> {
    return fetchValidated(documentationSchema, base(schoolUuid, lessonUuid));
}

// Both signatures use the method the regulation allows: the person is
// identified by being logged into this system, so there is nothing to draw. The
// backend defaults the method when the body omits it, so neither call sends one.
export function signAsInstructor(
    schoolUuid: string,
    lessonUuid: string,
): Promise<LessonDocumentation> {
    return fetchValidated(
        documentationSchema,
        `${base(schoolUuid, lessonUuid)}sign/instructor/`,
        { method: 'POST', body: {} },
    );
}

// The staff path records a paper signature and nothing else: the backend
// refuses any other method here, because a staff session is not the learner's
// identifier and password. The learner signs in their own panel.
export function confirmStudentPaperSignature(
    schoolUuid: string,
    lessonUuid: string,
): Promise<LessonDocumentation> {
    return fetchValidated(
        documentationSchema,
        `${base(schoolUuid, lessonUuid)}sign/student/`,
        { method: 'POST', body: { signatureMethod: 'paper' } },
    );
}

export function lockOfficialEntry(
    schoolUuid: string,
    lessonUuid: string,
): Promise<unknown> {
    return apiFetch(`${base(schoolUuid, lessonUuid)}lock/`, {
        method: 'POST',
        body: {},
    });
}

// One requested change to a locked entry. `oldValueHash` is a fingerprint, not the
// previous value: the point of an append-only record is that the old reading is not
// overwritten, and a hash proves what was there without reprinting it.
const amendmentSchema = z.object({
    uuid: z.string(),
    status: z.string(),
    statusLabel: z.string(),
    fieldName: z.string(),
    fieldLabel: z.string(),
    newValue: z.string(),
    reason: z.string().default(''),
    requestedByName: z.string().default(''),
    resolvedByName: z.string().default(''),
    resolutionNote: z.string().default(''),
    resolvedAt: z.string().nullable(),
    createdAt: z.string(),
});

const amendmentListSchema = z.object({
    items: z.array(amendmentSchema),
    // Which fields may be corrected at all, as the backend defines them:
    // { fieldName: label }. The client never invents this list.
    fields: z.record(z.string(), z.string()).default({}),
});

export type LessonAmendment = z.infer<typeof amendmentSchema>;
export type LessonAmendmentList = z.infer<typeof amendmentListSchema>;

export function fetchAmendments(
    schoolUuid: string,
    lessonUuid: string,
): Promise<LessonAmendmentList> {
    return fetchValidated(
        amendmentListSchema,
        `${base(schoolUuid, lessonUuid)}amendments/`,
    );
}

export function requestAmendment(
    schoolUuid: string,
    lessonUuid: string,
    body: { fieldName: string; newValue: string; reason: string },
): Promise<unknown> {
    return apiFetch(`${base(schoolUuid, lessonUuid)}amendments/`, {
        method: 'POST',
        body,
    });
}

// The trail of who read, edited, signed and locked. Read-only by design: an
// audit log that a client could write would not be one.
const auditEntrySchema = z.object({
    uuid: z.string(),
    actionLabel: z.string(),
    actorName: z.string().default(''),
    membershipPosition: z.string().default(''),
    createdAt: z.string(),
});

const auditListSchema = z.object({
    items: z.array(auditEntrySchema),
    totalCount: z.number().int(),
});

export type LessonAuditEntry = z.infer<typeof auditEntrySchema>;
export type LessonAuditList = z.infer<typeof auditListSchema>;

export function fetchAuditLog(
    schoolUuid: string,
    lessonUuid: string,
): Promise<LessonAuditList> {
    return fetchValidated(
        auditListSchema,
        `${base(schoolUuid, lessonUuid)}audit-log/?limit=30`,
    );
}
