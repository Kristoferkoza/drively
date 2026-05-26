import { z } from 'zod';

export const rawSchoolSettingsSchema = z.object({
    data: z.object({
        uuid: z.uuid(),
        name: z.string(),
        description: z.string(),
        city: z.string(),
        street: z.string(),
        postalCode: z.string(),
        phone: z.string(),
        email: z.string(),
        website: z.string(),
        imageUrl: z.string(),
        openingHours: z.string(),
    }),
    organization: z.object({
        joinCode: z.string(),
        registryNumber: z.string(),
        registryAuthority: z.string(),
        isRegistryVerified: z.boolean(),
        registryVerifiedAt: z.string().nullable(),
        activeStaffCount: z.number(),
        activeVehiclesCount: z.number(),
        activeCourseOffersCount: z.number(),
        activeStudentsCount: z.number(),
    }),
    preferences: z.object({
        isActive: z.boolean(),
    }),
});

export type SchoolSettings = z.infer<typeof rawSchoolSettingsSchema>;
export type SchoolSettingsData = SchoolSettings['data'];
export type SchoolSettingsOrganization = SchoolSettings['organization'];
export type SchoolSettingsPreferences = SchoolSettings['preferences'];
