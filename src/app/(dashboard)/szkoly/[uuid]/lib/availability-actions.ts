'use server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { schoolRoutes } from '@/lib/routes';
import {
    type DayAvailability,
    type DayOfWeek,
    type WeeklyAvailability,
} from '@/lib/time';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';

import {
    availabilityDateExceptionsFormSchema,
    availabilityWeeklyFormSchema,
    type AvailabilityDateExceptionsFormData,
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

const getFormArrayIndexes = (
    formData: FormData,
    fieldName: string,
): number[] => {
    const indexes = new Set<number>();
    const prefix = `${fieldName}.`;

    for (const key of formData.keys()) {
        if (!key.startsWith(prefix)) continue;

        const [index] = key.slice(prefix.length).split('.');
        const numericIndex = Number(index);

        if (!Number.isInteger(numericIndex) || numericIndex < 0) continue;

        indexes.add(numericIndex);
    }

    return [...indexes].sort((first, second) => first - second);
};

const buildDateExceptionsInput = (formData: FormData) => ({
    schoolUuid: getStringValue(formData, 'schoolUuid'),
    exceptions: getFormArrayIndexes(formData, 'exceptions').map((index) => {
        const uuid = getStringValue(formData, `exceptions.${index}.uuid`);

        return {
            ...(uuid ? { uuid } : {}),
            date: getStringValue(formData, `exceptions.${index}.date`),
            from: getTimeValue(formData, `exceptions.${index}.from`, '08:00'),
            to: getTimeValue(formData, `exceptions.${index}.to`, '16:00'),
            isAvailable:
                getStringValue(formData, `exceptions.${index}.isAvailable`) ===
                'true',
            note: getStringValue(formData, `exceptions.${index}.note`),
        };
    }),
});

const toDateExceptionsPayload = (
    values: AvailabilityDateExceptionsFormData,
): AvailabilityDateExceptionPayload[] =>
    values.exceptions.map(({ date, from, to, isAvailable, note }) => ({
        date,
        from,
        to,
        isAvailable,
        note,
    }));

const getAvailabilityPaths = (schoolUuid: string) => [
    schoolRoutes.dashboard.format({ schoolUuid }),
    schoolRoutes.availability.format({ schoolUuid }),
    schoolRoutes.settingsAvailability.format({ schoolUuid }),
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

const updateDateExceptionsAvailability = async ({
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
    const input = buildDateExceptionsInput(formData);
    if (!input.schoolUuid) {
        return {
            success: false,
            message: 'Brakuje identyfikatora szkoły.',
        };
    }

    const parsed = availabilityDateExceptionsFormSchema.safeParse(input);

    if (!parsed.success) {
        return {
            success: false,
            message: 'Nieprawidłowy zakres wyjątków dostępności.',
        };
    }

    return updateAvailability({
        endpoint,
        payload: { dateExceptions: toDateExceptionsPayload(parsed.data) },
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
        endpoint: schoolsApiPaths.membershipOwnAvailability.format({
            schoolUuid,
        }),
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
    return updateDateExceptionsAvailability({
        endpoint: schoolsApiPaths.membershipOwnAvailability.format({
            schoolUuid,
        }),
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
        endpoint: schoolsApiPaths.membershipAvailability.format({
            schoolUuid,
        }),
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
    return updateDateExceptionsAvailability({
        endpoint: schoolsApiPaths.membershipAvailability.format({
            schoolUuid,
        }),
        successMessage: 'Wyjątki dostępności szkoły zostały zapisane.',
        fallbackErrorMessage:
            'Nie udało się zapisać wyjątków dostępności szkoły.',
        formData,
    });
};
