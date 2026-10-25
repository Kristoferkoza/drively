import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';

// `isAvailable` carries both meanings: false is time off, true is extra time
// offered outside the usual week. The backend keeps them in one list because
// they are the same override with opposite sign.
const dateExceptionSchema = z.object({
    uuid: z.string(),
    date: z.string(), // 'YYYY-MM-DD'
    from: z.string(), // 'HH:MM'
    to: z.string(),
    isAvailable: z.boolean(),
    note: z.string().default(''),
});

const profileSchema = z.object({
    dateExceptions: z.array(dateExceptionSchema),
});

export type AvailabilityException = z.infer<typeof dateExceptionSchema>;
export type AvailabilityProfile = z.infer<typeof profileSchema>;

const base = (schoolUuid: string) =>
    `/api/v1/schools/memberships/${schoolUuid}/availability/me/`;

export function fetchMyAvailability(
    schoolUuid: string,
): Promise<AvailabilityProfile> {
    return fetchValidated(profileSchema, base(schoolUuid));
}

export type NewException = {
    date: string;
    from: string;
    to: string;
    isAvailable: boolean;
    note: string;
};

export function createAvailabilityException(
    schoolUuid: string,
    exception: NewException,
): Promise<unknown> {
    return apiFetch(`${base(schoolUuid)}date-exceptions/`, {
        method: 'POST',
        body: exception,
    });
}

// Only what the removal sheet names; the backend decides which lessons depend on the entry.
const removalPreviewSchema = z.object({
    hasLessonConflicts: z.boolean(),
    conflictingLessonsCount: z.number().int(),
    conflictingLessons: z.array(
        z.object({
            uuid: z.string(),
            date: z.string(),
            from: z.string(),
            to: z.string(),
            studentName: z.string(),
        }),
    ),
});

export type RemovalPreview = z.infer<typeof removalPreviewSchema>;

// The preview judges a whole replacement list, so it gets every entry but the removed one, past ones too.
export function previewExceptionRemoval(
    schoolUuid: string,
    exceptions: readonly AvailabilityException[],
    removedUuid: string,
): Promise<RemovalPreview> {
    return fetchValidated(removalPreviewSchema, `${base(schoolUuid)}preview/`, {
        method: 'POST',
        body: {
            dateExceptions: exceptions
                .filter((exception) => exception.uuid !== removedUuid)
                .map(({ date, from, to, isAvailable, note }) => ({
                    date,
                    from,
                    to,
                    isAvailable,
                    note,
                })),
        },
    });
}

export function deleteAvailabilityException(
    schoolUuid: string,
    exceptionUuid: string,
): Promise<unknown> {
    return apiFetch(`${base(schoolUuid)}date-exceptions/${exceptionUuid}/`, {
        method: 'DELETE',
    });
}
