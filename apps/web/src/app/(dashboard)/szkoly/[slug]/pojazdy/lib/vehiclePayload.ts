import type { SchoolVehicleFormInput } from './schemas';

/**
 * The request body of a vehicle write.
 *
 * Its own module rather than a private helper in `api.ts`, which is
 * `server-only` and therefore cannot be imported by a unit test. This is where the branch was dropped on the way
 * from the dialog to the request, and nothing else on the way said so (QA-46).
 */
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
    // QA-46: only ever sent on create, and only when the office had a
    // branch to choose. The edit shares this builder and the backend ignores
    // the key there, so omitting it keeps the request honest about intent.
    ...(input.branchUuid ? { branchUuid: input.branchUuid } : {}),
    // QA-46: only ever sent on create, and only when the office had a branch
    // to choose. The edit shares this payload builder and the backend ignores
    // the key there, so omitting it keeps the request honest about intent.
});
