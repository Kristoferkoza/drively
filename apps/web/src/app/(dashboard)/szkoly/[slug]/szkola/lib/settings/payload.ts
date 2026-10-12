import { isModuleEnabled } from '@/lib/feature-flags';
import { getBooleanValue, getStringValue } from '@/lib/forms/form-data';

import {
    schoolSettingsDataUpdateSchema,
    schoolSettingsOrganizationUpdateSchema,
    schoolSettingsPreferencesUpdateSchema,
} from './schemas';

const getCoordinateValue = (value: string): number | null => {
    return value === '' ? null : Number(value);
};

export const buildSettingsPayload = (
    formData: FormData,
): Record<string, unknown> => {
    const section = getStringValue(formData, 'section');

    if (section === 'data') {
        const parsed = schoolSettingsDataUpdateSchema.safeParse({
            schoolSlug: getStringValue(formData, 'schoolSlug'),
            section,
            name: getStringValue(formData, 'name'),
            description: getStringValue(formData, 'description'),
            city: getStringValue(formData, 'city'),
            street: getStringValue(formData, 'street'),
            postalCode: getStringValue(formData, 'postalCode'),
            latitude: getStringValue(formData, 'latitude'),
            longitude: getStringValue(formData, 'longitude'),
            phone: getStringValue(formData, 'phone'),
            email: getStringValue(formData, 'email'),
            website: getStringValue(formData, 'website'),
            openingHours: getStringValue(formData, 'openingHours'),
        });

        if (!parsed.success) return {};

        return {
            data: {
                name: parsed.data.name,
                description: parsed.data.description,
                city: parsed.data.city,
                street: parsed.data.street,
                postalCode: parsed.data.postalCode,
                latitude: getCoordinateValue(parsed.data.latitude),
                longitude: getCoordinateValue(parsed.data.longitude),
                phone: parsed.data.phone,
                email: parsed.data.email,
                website: parsed.data.website,
                openingHours: parsed.data.openingHours,
            },
        };
    }

    if (section === 'organization') {
        const parsed = schoolSettingsOrganizationUpdateSchema.safeParse({
            schoolSlug: getStringValue(formData, 'schoolSlug'),
            section,
            registryNumber: getStringValue(formData, 'registryNumber'),
            registryAuthority: getStringValue(formData, 'registryAuthority'),
        });

        if (!parsed.success) return {};

        return {
            organization: {
                registryNumber: parsed.data.registryNumber,
                registryAuthority: parsed.data.registryAuthority,
            },
        };
    }

    if (section === 'preferences') {
        const parsed = schoolSettingsPreferencesUpdateSchema.safeParse({
            schoolSlug: getStringValue(formData, 'schoolSlug'),
            section,
            isActive: getBooleanValue(formData, 'isActive'),
            cancellationPolicyHours: getStringValue(
                formData,
                'cancellationPolicyHours',
            ),
        });

        if (!parsed.success) return {};

        return {
            preferences: {
                // The form does not show the switch while the search is off, so
                // it sends nothing rather than a value nobody chose.
                ...(isModuleEnabled('marketplace')
                    ? { isActive: parsed.data.isActive }
                    : {}),
                cancellationPolicyHours: Number(
                    parsed.data.cancellationPolicyHours,
                ),
            },
        };
    }

    return {};
};

// The join switch saves on its own, so "Zapisz organizację" never sends it back.
export const buildJoinCodeEnabledPayload = (enabled: boolean) => ({
    organization: { joinCodeEnabled: enabled },
});
