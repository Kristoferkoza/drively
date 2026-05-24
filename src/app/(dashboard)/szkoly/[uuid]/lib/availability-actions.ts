'use server';

import { revalidatePath } from 'next/cache';

import {
    type DayAvailability,
    type DayOfWeek,
    type WeeklyAvailability,
} from '@/lib/time';
import { api } from '@/server';
import type { FormState } from '@/types/formState';

const getStringValue = (formData: FormData, name: string): string => {
    const value = formData.get(name);
    return typeof value === 'string' ? value.trim() : '';
};

const getTimeValue = (
    formData: FormData,
    name: string,
    fallback: string,
): string => getStringValue(formData, name) || fallback;

const buildDayAvailability = (
    formData: FormData,
    day: DayOfWeek,
): DayAvailability => {
    const enabled = formData.get(`${day}.enabled`) === 'on';
    const from = getTimeValue(formData, `${day}.from`, '08:00');
    const to = getTimeValue(formData, `${day}.to`, '16:00');

    return enabled
        ? { enabled: true, ranges: [{ from, to }] }
        : { enabled: false, ranges: [] };
};

const buildWeeklyAvailability = (formData: FormData): WeeklyAvailability => ({
    MONDAY: buildDayAvailability(formData, 'MONDAY'),
    TUESDAY: buildDayAvailability(formData, 'TUESDAY'),
    WEDNESDAY: buildDayAvailability(formData, 'WEDNESDAY'),
    THURSDAY: buildDayAvailability(formData, 'THURSDAY'),
    FRIDAY: buildDayAvailability(formData, 'FRIDAY'),
    SATURDAY: buildDayAvailability(formData, 'SATURDAY'),
    SUNDAY: buildDayAvailability(formData, 'SUNDAY'),
});

const revalidateAvailabilityPages = (schoolUuid: string) => {
    revalidatePath(`/szkoly/${schoolUuid}`);
    revalidatePath(`/szkoly/${schoolUuid}/dostepnosc`);
    revalidatePath(`/szkoly/${schoolUuid}/ustawienia/dostepnosc`);
};

const getAvailabilityErrorMessage = async (
    response: Response,
    fallback: string,
): Promise<string> => {
    try {
        const raw = await response.json();
        if (typeof raw?.detail === 'string') return raw.detail;
        if (Array.isArray(raw?.detail)) return raw.detail.join(' ');
        if (typeof raw?.weeklyAvailability === 'string') {
            return raw.weeklyAvailability;
        }
    } catch {
        return fallback;
    }

    return fallback;
};

const updateAvailability = async ({
    endpoint,
    successMessage,
    fallbackErrorMessage,
    formData,
}: {
    endpoint: string;
    successMessage: string;
    fallbackErrorMessage: string;
    formData: FormData;
}): Promise<FormState> => {
    const schoolUuid = getStringValue(formData, 'schoolUuid');
    if (!schoolUuid) {
        return {
            success: false,
            message: 'Brakuje identyfikatora szkoły.',
        };
    }

    try {
        const response = await api.patch(endpoint, {
            weeklyAvailability: buildWeeklyAvailability(formData),
        });

        if (!response.ok) {
            return {
                success: false,
                message: await getAvailabilityErrorMessage(
                    response,
                    fallbackErrorMessage,
                ),
            };
        }

        revalidateAvailabilityPages(schoolUuid);
        return {
            success: true,
            message: successMessage,
        };
    } catch (error) {
        console.error('[updateAvailability] API error:', error);
        return {
            success: false,
            message: fallbackErrorMessage,
        };
    }
};

export const updateMyAvailabilityAction = async (
    _state: FormState,
    formData: FormData,
): Promise<FormState> => {
    const schoolUuid = getStringValue(formData, 'schoolUuid');
    return updateAvailability({
        endpoint: `/api/v1/schools/memberships/${schoolUuid}/availability/me/`,
        successMessage: 'Dostępność instruktora została zapisana.',
        fallbackErrorMessage: 'Nie udało się zapisać dostępności instruktora.',
        formData,
    });
};

export const updateSchoolAvailabilityAction = async (
    _state: FormState,
    formData: FormData,
): Promise<FormState> => {
    const schoolUuid = getStringValue(formData, 'schoolUuid');
    return updateAvailability({
        endpoint: `/api/v1/schools/memberships/${schoolUuid}/availability/`,
        successMessage: 'Dostępność szkoły została zapisana.',
        fallbackErrorMessage: 'Nie udało się zapisać dostępności szkoły.',
        formData,
    });
};
