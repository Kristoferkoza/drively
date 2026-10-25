import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';

// Three sections because the backend answers in three, and they are genuinely
// different kinds of thing: contact data the school edits, organisation facts
// it cannot, and preferences that change how the product behaves.
const dataSchema = z.object({
    name: z.string(),
    description: z.string().default(''),
    city: z.string().default(''),
    street: z.string().default(''),
    postalCode: z.string().default(''),
    phone: z.string().default(''),
    email: z.string().default(''),
    website: z.string().default(''),
    openingHours: z.string().default(''),
});

const organizationSchema = z.object({
    joinCode: z.string().default(''),
    joinCodeEnabled: z.boolean(),
    registryNumber: z.string().default(''),
    registryAuthority: z.string().default(''),
    isRegistryVerified: z.boolean(),
    activeStaffCount: z.number().int(),
    activeVehiclesCount: z.number().int(),
    activeCourseOffersCount: z.number().int(),
    activeStudentsCount: z.number().int(),
});

const preferencesSchema = z.object({
    isActive: z.boolean(),
    cancellationPolicyHours: z.number().int(),
});

const settingsSchema = z.object({
    data: dataSchema,
    organization: organizationSchema,
    preferences: preferencesSchema,
    // Sent back with a save, so one from an older read is refused instead of
    // undoing a colleague's edit.
    updatedAt: z.string(),
});

export type SchoolSettings = z.infer<typeof settingsSchema>;
type SchoolSettingsData = z.infer<typeof dataSchema>;

const url = (schoolUuid: string) =>
    `/api/v1/schools/memberships/${schoolUuid}/settings/`;

export function fetchSchoolSettings(
    schoolUuid: string,
): Promise<SchoolSettings> {
    return fetchValidated(settingsSchema, url(schoolUuid));
}

export type SchoolSettingsEdit = Partial<
    Pick<
        SchoolSettingsData,
        'phone' | 'email' | 'website' | 'openingHours' | 'description'
    >
>;

// Name, city and street are deliberately absent. They feed the public listing,
// the slug and the map pin, so changing them is a decision made looking at the
// consequences, not a correction typed at the kerb.
export function updateSchoolSettings(
    schoolUuid: string,
    edit: SchoolSettingsEdit,
    expectedUpdatedAt: string | undefined,
): Promise<unknown> {
    return apiFetch(url(schoolUuid), {
        method: 'PATCH',
        body: { data: edit, expectedUpdatedAt },
    });
}
