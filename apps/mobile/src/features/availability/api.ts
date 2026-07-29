import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';

/**
 * One dated exception to the instructor's weekly plan.
 *
 * `isAvailable` carries both meanings the screen needs: false is time off, true
 * is extra time offered outside the usual week. The backend keeps them in one
 * list because they are the same override with opposite sign - splitting them
 * on the client would invent a distinction the data does not have.
 */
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

export function deleteAvailabilityException(
    schoolUuid: string,
    exceptionUuid: string,
): Promise<unknown> {
    return apiFetch(`${base(schoolUuid)}date-exceptions/${exceptionUuid}/`, {
        method: 'DELETE',
    });
}
