import { z } from 'zod';

import { mediaUploadLimitSchema } from '@/lib/media-upload-limits';
import { schoolSlugSchema } from '@/lib/schemas/transforms';

const requiredTrimmedString = (error: string) =>
    z.string().trim().min(1, { error });

const optionalEmail = z
    .string()
    .trim()
    .refine((value) => value === '' || z.email().safeParse(value).success, {
        error: 'Podaj poprawny adres e-mail.',
    });

const optionalCoordinate = (label: string, min: number, max: number) =>
    z
        .string()
        .trim()
        .refine((value) => value === '' || Number.isFinite(Number(value)), {
            error: `${label} musi być liczbą.`,
        })
        .refine(
            (value) =>
                value === '' || (Number(value) >= min && Number(value) <= max),
            { error: `${label} jest poza dozwolonym zakresem.` },
        );

const optionalUrl = (error: string) =>
    z
        .string()
        .trim()
        .refine((value) => value === '' || z.url().safeParse(value).success, {
            error,
        });

export const rawSchoolSettingsSchema = z.object({
    data: z.object({
        uuid: z.uuid(),
        name: z.string(),
        description: z.string(),
        city: z.string(),
        street: z.string(),
        postalCode: z.string(),
        latitude: z.number().nullable(),
        longitude: z.number().nullable(),
        phone: z.string(),
        email: z.string(),
        website: z.string(),
        imageUrl: z.string(),
        logoUrl: z.string(),
        openingHours: z.string(),
        mediaLimits: z.object({
            coverImage: mediaUploadLimitSchema,
            logo: mediaUploadLimitSchema,
        }),
    }),
    organization: z.object({
        joinCode: z.string(),
        joinCodeEnabled: z.boolean(),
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
        cancellationPolicyHours: z.number().int().min(0),
    }),
});

export type SchoolSettings = z.infer<typeof rawSchoolSettingsSchema>;
export type SchoolSettingsData = SchoolSettings['data'];
export type SchoolSettingsOrganization = SchoolSettings['organization'];
export type SchoolSettingsPreferences = SchoolSettings['preferences'];

export const schoolSettingsDataUpdateSchema = z
    .object({
        schoolSlug: schoolSlugSchema,
        section: z.literal('data'),
        name: requiredTrimmedString('Nazwa szkoły jest wymagana.'),
        description: z.string().trim(),
        city: requiredTrimmedString('Miasto jest wymagane.'),
        street: z.string().trim(),
        postalCode: z.string().trim(),
        latitude: optionalCoordinate('Szerokość geograficzna', -90, 90),
        longitude: optionalCoordinate('Długość geograficzna', -180, 180),
        phone: z.string().trim(),
        email: optionalEmail,
        website: optionalUrl('Podaj poprawny adres strony internetowej.'),
        openingHours: z.string().trim(),
    })
    .refine(
        (value) =>
            (value.latitude === '' && value.longitude === '') ||
            (value.latitude !== '' && value.longitude !== ''),
        {
            error: 'Szerokość i długość geograficzna muszą być uzupełnione razem.',
            path: ['latitude'],
        },
    );

export type SchoolSettingsDataUpdateInput = z.output<
    typeof schoolSettingsDataUpdateSchema
>;

export const schoolSettingsOrganizationUpdateSchema = z.object({
    schoolSlug: schoolSlugSchema,
    section: z.literal('organization'),
    joinCodeEnabled: z.boolean(),
    registryNumber: z.string().trim(),
    registryAuthority: z.string().trim(),
});

export type SchoolSettingsOrganizationUpdateInput = z.output<
    typeof schoolSettingsOrganizationUpdateSchema
>;

export const schoolSettingsPreferencesUpdateSchema = z.object({
    schoolSlug: schoolSlugSchema,
    section: z.literal('preferences'),
    isActive: z.boolean(),
    cancellationPolicyHours: z
        .string()
        .trim()
        .refine((value) => /^\d+$/.test(value), {
            error: 'Podaj liczbę godzin (0-168).',
        })
        .refine((value) => Number(value) <= 168, {
            error: 'Maksymalne wyprzedzenie to 168 h (7 dni).',
        }),
});

export type SchoolSettingsPreferencesUpdateInput = z.output<
    typeof schoolSettingsPreferencesUpdateSchema
>;
