import type { SchoolSettingsData } from '../../../lib/settings/schemas';

export const getSchoolDataDefaultValues = (
    schoolSlug: string,
    settings: SchoolSettingsData,
) => ({
    schoolSlug,
    section: 'data' as const,
    name: settings.name,
    description: settings.description,
    city: settings.city,
    street: settings.street,
    postalCode: settings.postalCode,
    latitude: settings.latitude?.toString() ?? '',
    longitude: settings.longitude?.toString() ?? '',
    phone: settings.phone,
    email: settings.email,
    website: settings.website,
    openingHours: settings.openingHours,
});
