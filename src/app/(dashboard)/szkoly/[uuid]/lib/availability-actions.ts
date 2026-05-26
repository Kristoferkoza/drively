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

const getPositiveIntegerValue = (formData: FormData, name: string): number => {
    const value = Number.parseInt(getStringValue(formData, name), 10);
    return Number.isFinite(value) && value > 0 ? value : 0;
};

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

interface AvailabilityDateExceptionPayload {
    date: string;
    from: string;
    to: string;
    isAvailable: boolean;
    note: string;
}

const buildDateExceptions = (formData: FormData): AvailabilityDateExceptionPayload[] => {
    const count = getPositiveIntegerValue(formData, 'exceptionsCount');
    const exceptions: AvailabilityDateExceptionPayload[] = [];

    for (let index = 0; index < count; index += 1) {
        const date = getStringValue(formData, `exception.${index}.date`);
        if (!date) continue;

        exceptions.push({
            date,
            from: getTimeValue(formData, `exception.${index}.from`, '08:00'),
            to: getTimeValue(formData, `exception.${index}.to`, '16:00'),
            isAvailable:
                getStringValue(formData, `exception.${index}.isAvailable`) === 'true',
            note: getStringValue(formData, `exception.${index}.note`),
        });
    }

    return exceptions;
};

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
        if (Array.isArray(raw?.conflicts)) return raw.conflicts.join(' ');
        if (typeof raw?.weeklyAvailability === 'string') {
            return raw.weeklyAvailability;
        }
        if (typeof raw?.dateExceptions === 'string') {
            return raw.dateExceptions;
        }
        if (Array.isArray(raw?.dateExceptions)) {
            return raw.dateExceptions.join(' ');
        }
    } catch {
        return fallback;
    }

    return fallback;
};

const updateAvailability = async ({
    endpoint,
    payload,
    successMessage,
    fallbackErrorMessage,
    formData,
}: {
    endpoint: string;
    payload: Record<string, unknown>;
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
        const response = await api.patch(endpoint, payload);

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
        payload: { weeklyAvailability: buildWeeklyAvailability(formData) },
        successMessage: 'Dostępność instruktora została zapisana.',
        fallbackErrorMessage: 'Nie udało się zapisać dostępności instruktora.',
        formData,
    });
};

export const updateMyAvailabilityDateExceptionsAction = async (
    _state: FormState,
    formData: FormData,
): Promise<FormState> => {
    const schoolUuid = getStringValue(formData, 'schoolUuid');
    return updateAvailability({
        endpoint: `/api/v1/schools/memberships/${schoolUuid}/availability/me/`,
        payload: { dateExceptions: buildDateExceptions(formData) },
        successMessage: 'Wyjątki dostępności instruktora zostały zapisane.',
        fallbackErrorMessage: 'Nie udało się zapisać wyjątków dostępności instruktora.',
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
        payload: { weeklyAvailability: buildWeeklyAvailability(formData) },
        successMessage: 'Dostępność szkoły została zapisana.',
        fallbackErrorMessage: 'Nie udało się zapisać dostępności szkoły.',
        formData,
    });
};

export const updateSchoolAvailabilityDateExceptionsAction = async (
    _state: FormState,
    formData: FormData,
): Promise<FormState> => {
    const schoolUuid = getStringValue(formData, 'schoolUuid');
    return updateAvailability({
        endpoint: `/api/v1/schools/memberships/${schoolUuid}/availability/`,
        payload: { dateExceptions: buildDateExceptions(formData) },
        successMessage: 'Wyjątki dostępności szkoły zostały zapisane.',
        fallbackErrorMessage: 'Nie udało się zapisać wyjątków dostępności szkoły.',
        formData,
    });
};
