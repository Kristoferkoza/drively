import type { z } from 'zod';

import type { ValidationResult } from '@/lib/actions';
import { isModuleEnabled } from '@/lib/feature-flags';
import { getBooleanValue, getStringValue } from '@/lib/forms/form-data';
import { toValidationResult } from '@/lib/forms/to-validation-result';

import {
    schoolSettingsDataUpdateSchema,
    schoolSettingsOrganizationUpdateSchema,
    schoolSettingsPreferencesUpdateSchema,
} from './schemas';

const SETTINGS_INVALID_MESSAGE = 'Sprawdź dane w formularzu ustawień.';

/** One section's save: the school it addresses, the version the form read, and the section's fields. */
export interface SchoolSettingsUpdate {
    schoolSlug: string;
    expectedUpdatedAt: string;
    changes: Record<string, unknown>;
}

const getCoordinateValue = (value: string): number | null => {
    return value === '' ? null : Number(value);
};

const toSettingsUpdate = <TInput extends { schoolSlug: string }>(
    formData: FormData,
    parsed: z.ZodSafeParseResult<TInput>,
    toChanges: (input: TInput) => Record<string, unknown>,
): ValidationResult<SchoolSettingsUpdate> => {
    const validation = toValidationResult(parsed, SETTINGS_INVALID_MESSAGE);
    if (!validation.success) return validation;

    return {
        success: true,
        data: {
            schoolSlug: validation.data.schoolSlug,
            expectedUpdatedAt: getStringValue(formData, 'expectedUpdatedAt'),
            changes: toChanges(validation.data),
        },
    };
};

export const parseSchoolDataUpdate = (formData: FormData) =>
    toSettingsUpdate(
        formData,
        schoolSettingsDataUpdateSchema.safeParse({
            schoolSlug: getStringValue(formData, 'schoolSlug'),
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
        }),
        (input) => ({
            data: {
                name: input.name,
                description: input.description,
                city: input.city,
                street: input.street,
                postalCode: input.postalCode,
                latitude: getCoordinateValue(input.latitude),
                longitude: getCoordinateValue(input.longitude),
                phone: input.phone,
                email: input.email,
                website: input.website,
                openingHours: input.openingHours,
            },
        }),
    );

export const parseSchoolOrganizationUpdate = (formData: FormData) =>
    toSettingsUpdate(
        formData,
        schoolSettingsOrganizationUpdateSchema.safeParse({
            schoolSlug: getStringValue(formData, 'schoolSlug'),
            registryNumber: getStringValue(formData, 'registryNumber'),
            registryAuthority: getStringValue(formData, 'registryAuthority'),
        }),
        (input) => ({
            organization: {
                registryNumber: input.registryNumber,
                registryAuthority: input.registryAuthority,
            },
        }),
    );

export const parseSchoolPreferencesUpdate = (formData: FormData) =>
    toSettingsUpdate(
        formData,
        schoolSettingsPreferencesUpdateSchema.safeParse({
            schoolSlug: getStringValue(formData, 'schoolSlug'),
            isActive: getBooleanValue(formData, 'isActive'),
            cancellationPolicyHours: getStringValue(
                formData,
                'cancellationPolicyHours',
            ),
        }),
        (input) => ({
            preferences: {
                // The form does not show the switch while the search is off, so
                // it sends nothing rather than a value nobody chose.
                ...(isModuleEnabled('marketplace')
                    ? { isActive: input.isActive }
                    : {}),
                cancellationPolicyHours: Number(input.cancellationPolicyHours),
            },
        }),
    );

// The join switch saves on its own, so "Zapisz organizację" never sends it back.
export const buildJoinCodeEnabledPayload = (enabled: boolean) => ({
    organization: { joinCodeEnabled: enabled },
});
