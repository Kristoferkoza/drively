import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';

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
});

const permissionsSchema = z.object({
    canEditOfficialEntry: z.boolean(),
    canSignOfficialEntry: z.boolean(),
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

const base = (schoolUuid: string, lessonUuid: string) =>
    `/api/v1/schools/memberships/${schoolUuid}/lessons/${lessonUuid}/documentation/`;

export function fetchLessonDocumentation(
    schoolUuid: string,
    lessonUuid: string,
): Promise<LessonDocumentation> {
    return fetchValidated(documentationSchema, base(schoolUuid, lessonUuid));
}

export type OfficialEntryEdit = {
    officialTopic?: string;
    startLocation?: string;
    kilometers?: string;
};

export function updateOfficialEntry(
    schoolUuid: string,
    lessonUuid: string,
    officialEntry: OfficialEntryEdit,
): Promise<LessonDocumentation> {
    return fetchValidated(documentationSchema, base(schoolUuid, lessonUuid), {
        method: 'PATCH',
        body: { officialEntry },
    });
}

/**
 * Both signatures use the same method the regulation allows: the person is
 * identified by being logged into this system (§ 6 ust. 7), so there is nothing
 * to draw and no certificate to hold. The backend defaults the method when the
 * body omits it, which is why neither call sends one.
 */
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

export function confirmStudentSignature(
    schoolUuid: string,
    lessonUuid: string,
): Promise<LessonDocumentation> {
    return fetchValidated(
        documentationSchema,
        `${base(schoolUuid, lessonUuid)}sign/student/`,
        { method: 'POST', body: {} },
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
