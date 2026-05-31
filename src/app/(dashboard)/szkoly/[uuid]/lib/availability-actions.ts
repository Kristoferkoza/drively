'use server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import {
    type DayAvailability,
    type DayOfWeek,
    type WeeklyAvailability,
} from '@/lib/time';
import { api } from '@/server';
import type { FormState } from '@/types/formState';

import {
    availabilityWeeklyFormSchema,
    type AvailabilityWeeklyFormData,
} from './availability-schemas';

const getStringValue = (formData: FormData, name: string): string => {
    const value = formData.get(name);
    return typeof value === 'string' ? value.trim() : '';
};

const getTimeValue = (
    formData: FormData,
    name: string,
    fallback: string,
): string => getStringValue(formData, name) || fallback;

const getBooleanValue = (formData: FormData, name: string): boolean => {
    const value = formData.get(name);
    return value === 'true' || value === 'on';
};

const getPositiveIntegerValue = (formData: FormData, name: string): number => {
    const value = Number.parseInt(getStringValue(formData, name), 10);
    return Number.isFinite(value) && value > 0 ? value : 0;
};

const buildAvailabilityDayInput = (formData: FormData, day: DayOfWeek) => ({
    enabled: getBooleanValue(formData, `${day}.enabled`),
    from: getTimeValue(formData, `${day}.from`, '08:00'),
    to: getTimeValue(formData, `${day}.to`, '16:00'),
});

const buildWeeklyAvailabilityInput = (formData: FormData) => ({
    schoolUuid: getStringValue(formData, 'schoolUuid'),
    MONDAY: buildAvailabilityDayInput(formData, 'MONDAY'),
    TUESDAY: buildAvailabilityDayInput(formData, 'TUESDAY'),
    WEDNESDAY: buildAvailabilityDayInput(formData, 'WEDNESDAY'),
    THURSDAY: buildAvailabilityDayInput(formData, 'THURSDAY'),
    FRIDAY: buildAvailabilityDayInput(formData, 'FRIDAY'),
    SATURDAY: buildAvailabilityDayInput(formData, 'SATURDAY'),
    SUNDAY: buildAvailabilityDayInput(formData, 'SUNDAY'),
});

const toDayAvailability = ({
    enabled,
    from,
    to,
}: AvailabilityWeeklyFormData[DayOfWeek]): DayAvailability =>
    enabled
        ? { enabled: true, ranges: [{ from, to }] }
        : { enabled: false, ranges: [] };

const toWeeklyAvailability = (
    values: AvailabilityWeeklyFormData,
): WeeklyAvailability => ({
    MONDAY: toDayAvailability(values.MONDAY),
    TUESDAY: toDayAvailability(values.TUESDAY),
    WEDNESDAY: toDayAvailability(values.WEDNESDAY),
    THURSDAY: toDayAvailability(values.THURSDAY),
    FRIDAY: toDayAvailability(values.FRIDAY),
    SATURDAY: toDayAvailability(values.SATURDAY),
    SUNDAY: toDayAvailability(values.SUNDAY),
});

interface AvailabilityDateExceptionPayload {
    date: string;
    from: string;
    to: string;
    isAvailable: boolean;
    note: string;
}

const buildDateExceptions = (
    formData: FormData,
): AvailabilityDateExceptionPayload[] => {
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
                getStringValue(formData, `exception.${index}.isAvailable`) ===
                'true',
            note: getStringValue(formData, `exception.${index}.note`),
        });
    }

    return exceptions;
};

const getAvailabilityPaths = (schoolUuid: string) => [
    `/szkoly/${schoolUuid}`,
    `/szkoly/${schoolUuid}/dostepnosc`,
    `/szkoly/${schoolUuid}/ustawienia/dostepnosc`,
];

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

    return runMutationAction({
        mutate: () => api.patch(endpoint, payload),
        isSuccess: responseSucceeded,
        failure: async (response) => ({
            success: false,
            message: await parseApiErrorMessage(response, fallbackErrorMessage),
        }),
        revalidate: () => getAvailabilityPaths(schoolUuid),
        success: () => ({
            success: true,
            message: successMessage,
        }),
        errorMessage: fallbackErrorMessage,
        logLabel: 'updateAvailability',
    });
};

const updateWeeklyAvailability = async ({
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
    const input = buildWeeklyAvailabilityInput(formData);
    if (!input.schoolUuid) {
        return {
            success: false,
            message: 'Brakuje identyfikatora szkoły.',
        };
    }

    const parsed = availabilityWeeklyFormSchema.safeParse(input);

    if (!parsed.success) {
        return {
            success: false,
            message: 'Nieprawidłowy zakres dostępności.',
        };
    }

    return updateAvailability({
        endpoint,
        payload: { weeklyAvailability: toWeeklyAvailability(parsed.data) },
        successMessage,
        fallbackErrorMessage,
        formData,
    });
};

export const updateMyAvailabilityAction = async (
    _state: FormState,
    formData: FormData,
): Promise<FormState> => {
    const schoolUuid = getStringValue(formData, 'schoolUuid');
    return updateWeeklyAvailability({
        endpoint: `/api/v1/schools/memberships/${schoolUuid}/availability/me/`,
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
        fallbackErrorMessage:
            'Nie udało się zapisać wyjątków dostępności instruktora.',
        formData,
    });
};

export const updateSchoolAvailabilityAction = async (
    _state: FormState,
    formData: FormData,
): Promise<FormState> => {
    const schoolUuid = getStringValue(formData, 'schoolUuid');
    return updateWeeklyAvailability({
        endpoint: `/api/v1/schools/memberships/${schoolUuid}/availability/`,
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
        fallbackErrorMessage:
            'Nie udało się zapisać wyjątków dostępności szkoły.',
        formData,
    });
};
