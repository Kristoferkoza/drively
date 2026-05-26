'use server';

import { revalidatePath } from 'next/cache';

import { api } from '@/server';
import type { FormState } from '@/types/formState';

const getStringValue = (formData: FormData, name: string): string => {
    const value = formData.get(name);
    return typeof value === 'string' ? value.trim() : '';
};

const getBooleanValue = (formData: FormData, name: string): boolean => {
    return formData.get(name) === 'on';
};

const getErrorMessage = async (
    response: Response,
    fallback: string,
): Promise<string> => {
    try {
        const raw = await response.json();
        if (typeof raw?.detail === 'string') return raw.detail;
        if (Array.isArray(raw?.detail)) return raw.detail.join(' ');

        const nestedMessages = Object.values(raw ?? {})
            .flatMap((value) => {
                if (Array.isArray(value)) return value;
                if (value && typeof value === 'object') {
                    return Object.values(value).flat();
                }
                return [];
            })
            .filter((value): value is string => typeof value === 'string');

        if (nestedMessages.length > 0) return nestedMessages.join(' ');
    } catch {
        return fallback;
    }

    return fallback;
};

const revalidateSettingsPages = (schoolUuid: string) => {
    revalidatePath(`/szkoly/${schoolUuid}`);
    revalidatePath(`/szkoly/${schoolUuid}/ustawienia`);
    revalidatePath(`/szkoly/${schoolUuid}/ustawienia/dane`);
    revalidatePath(`/szkoly/${schoolUuid}/ustawienia/organizacja`);
    revalidatePath(`/szkoly/${schoolUuid}/ustawienia/preferencje`);
};

const buildSettingsPayload = (formData: FormData): Record<string, unknown> => {
    const section = getStringValue(formData, 'section');

    if (section === 'data') {
        return {
            data: {
                name: getStringValue(formData, 'name'),
                description: getStringValue(formData, 'description'),
                city: getStringValue(formData, 'city'),
                street: getStringValue(formData, 'street'),
                postalCode: getStringValue(formData, 'postalCode'),
                phone: getStringValue(formData, 'phone'),
                email: getStringValue(formData, 'email'),
                website: getStringValue(formData, 'website'),
                imageUrl: getStringValue(formData, 'imageUrl'),
                openingHours: getStringValue(formData, 'openingHours'),
            },
        };
    }

    if (section === 'organization') {
        return {
            organization: {
                registryNumber: getStringValue(formData, 'registryNumber'),
                registryAuthority: getStringValue(formData, 'registryAuthority'),
            },
        };
    }

    if (section === 'preferences') {
        return {
            preferences: {
                isActive: getBooleanValue(formData, 'isActive'),
            },
        };
    }

    return {};
};

export const updateSchoolSettingsAction = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const schoolUuid = getStringValue(formData, 'schoolUuid');
    if (!schoolUuid) {
        return {
            success: false,
            message: 'Brakuje identyfikatora szkoły.',
        };
    }

    const payload = buildSettingsPayload(formData);
    if (Object.keys(payload).length === 0) {
        return {
            success: false,
            message: 'Nie udało się rozpoznać zapisywanej sekcji ustawień.',
        };
    }

    try {
        const response = await api.patch(
            `/api/v1/schools/memberships/${schoolUuid}/settings/`,
            payload,
        );

        if (!response.ok) {
            return {
                success: false,
                message: await getErrorMessage(
                    response,
                    'Nie udało się zapisać ustawień szkoły.',
                ),
            };
        }

        revalidateSettingsPages(schoolUuid);
        return {
            success: true,
            message: 'Ustawienia szkoły zostały zapisane.',
        };
    } catch (error) {
        console.error('[updateSchoolSettingsAction] API error:', error);
        return {
            success: false,
            message: 'Nie udało się zapisać ustawień szkoły.',
        };
    }
};
