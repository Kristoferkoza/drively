import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';

// One vehicle of a school's fleet, mirroring the backend SchoolVehicleSerializer
// (GET .../vehicles/ returns a plain array). registrationNumber/serviceNotes are
// allow_blank; inspection/insurance dates are nullable. status and transmission
// are fixed backend enums.
export const vehicleSchema = z.object({
    uuid: z.string(),
    brand: z.string(),
    model: z.string(),
    year: z.number().int(),
    registrationNumber: z.string(),
    licenseCategory: z.string(), // e.g. 'B'
    licenseCategoryName: z.string(),
    transmission: z.enum(['MANUAL', 'AUTOMATIC']),
    status: z.enum(['ACTIVE', 'SERVICE', 'RETIRED']),
    inspectionValidUntil: z.string().nullable(), // 'YYYY-MM-DD'
    insuranceValidUntil: z.string().nullable(),
    autocascoValidUntil: z.string().nullable(),
    serviceNotes: z.string(),
    isActive: z.boolean(),
    scheduledLessonsCount: z.number().int(),
    completedLessonsCount: z.number().int(),
});

export type Vehicle = z.infer<typeof vehicleSchema>;

const vehiclesSchema = z.array(vehicleSchema);

// The list endpoint returns every vehicle (no pagination); schools have a small
// fleet. Filters (status/category/search) and add/edit are later slices (G07+).
export function fetchSchoolVehicles(schoolUuid: string): Promise<Vehicle[]> {
    return fetchValidated(
        vehiclesSchema,
        `/api/v1/schools/memberships/${schoolUuid}/vehicles/`,
    );
}

// Single vehicle detail — same SchoolVehicleSerializer as the list item, so it
// reuses vehicleSchema. The detail screen renders the extra fields the list card
// omits (service notes, lesson counts).
export function fetchSchoolVehicle(
    schoolUuid: string,
    vehicleUuid: string,
): Promise<Vehicle> {
    return fetchValidated(
        vehicleSchema,
        `/api/v1/schools/memberships/${schoolUuid}/vehicles/${vehicleUuid}/`,
    );
}
