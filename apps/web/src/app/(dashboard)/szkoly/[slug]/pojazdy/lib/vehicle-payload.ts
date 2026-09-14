import type { SchoolVehicleFormInput } from './schemas';

/** Its own module, because `api.ts` is `server-only` and cannot be imported by a unit test. */
export const buildVehiclePayload = (input: SchoolVehicleFormInput) => ({
    brand: input.brand,
    model: input.model,
    year: input.year,
    registrationNumber: input.registrationNumber,
    licenseCategory: input.licenseCategory,
    transmission: input.transmission,
    status: input.status,
    inspectionValidUntil: input.inspectionValidUntil || null,
    insuranceValidUntil: input.insuranceValidUntil || null,
    autocascoValidUntil: input.autocascoValidUntil || null,
    serviceNotes: input.serviceNotes,
    // Only ever sent on create, and only when the office had a
    // branch to choose. The edit shares this builder and the backend ignores
    // the key there, so omitting it keeps the request honest about intent.
    ...(input.branchUuid ? { branchUuid: input.branchUuid } : {}),
    // Only ever sent on create, and only when the office had a branch
    // to choose. The edit shares this payload builder and the backend ignores
    // the key there, so omitting it keeps the request honest about intent.
});
