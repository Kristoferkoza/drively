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
// fleet. Filters (status/category/search) and adding a new vehicle are later
// slices (G07+); editing an existing one is not, see updateSchoolVehicle below.
export function fetchSchoolVehicles(schoolUuid: string): Promise<Vehicle[]> {
    return fetchValidated(
        vehiclesSchema,
        `/api/v1/schools/memberships/${schoolUuid}/vehicles/`,
    );
}

// Single vehicle detail, same SchoolVehicleSerializer as the list item, so it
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

// The backend write serializer (SchoolVehicleWriteSerializer) is a plain
// Serializer, not a partial ModelSerializer update: every field it declares is
// applied to the instance on save, and an omitted optional field (transmission,
// status, the three dates, serviceNotes) is replaced by that field's own
// default rather than left untouched. A caller MUST resend every field, not
// only the one it means to change, or the PATCH silently resets the rest
// (QA-MOBILE-020). VehicleEditForm builds this from the already-fetched
// Vehicle plus the edited subset for exactly that reason.
export type VehicleEditPayload = {
    brand: string;
    model: string;
    year: number;
    registrationNumber: string;
    licenseCategory: string;
    transmission: Vehicle['transmission'];
    status: Vehicle['status'];
    inspectionValidUntil: string | null;
    insuranceValidUntil: string | null;
    autocascoValidUntil: string | null;
    serviceNotes: string;
};

// Full-payload PATCH (see VehicleEditPayload above). Gated server-side on
// vehicles:manage (get_school_vehicle_management_membership); mobile only
// offers the action when the membership carries that capability.
export function updateSchoolVehicle(
    schoolUuid: string,
    vehicleUuid: string,
    payload: VehicleEditPayload,
): Promise<Vehicle> {
    return fetchValidated(
        vehicleSchema,
        `/api/v1/schools/memberships/${schoolUuid}/vehicles/${vehicleUuid}/`,
        { method: 'PATCH', body: payload },
    );
}
