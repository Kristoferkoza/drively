import type { ValidationResult } from '@/lib/actions';
import type {
    DayAvailability,
    DayOfWeek,
    WeeklyAvailability,
} from '@/lib/time';

import {
    availabilityDateExceptionsFormSchema,
    availabilityWeeklyFormSchema,
    type AvailabilityDateExceptionsFormData,
    type AvailabilityWeeklyFormData,
} from './availability-schemas';

interface AvailabilityMutationInput {
    schoolUuid: string;
    payload: Record<string, unknown>;
}

interface AvailabilityDateExceptionCreateInput {
    schoolUuid: string;
    exceptions: AvailabilityDateExceptionPayload[];
}

interface AvailabilityDateExceptionDeleteInput {
    schoolUuid: string;
    exceptionUuids: string[];
}

interface AvailabilityDateExceptionPayload {
    date: string;
    from: string;
    to: string;
    isAvailable: boolean;
    note: string;
}

export type {
    AvailabilityDateExceptionCreateInput,
    AvailabilityDateExceptionDeleteInput,
    AvailabilityMutationInput,
};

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

const buildAvailabilityDayInput = (formData: FormData, day: DayOfWeek) => ({
    enabled: getBooleanValue(formData, `${day}.enabled`),
    ranges: getFormArrayIndexes(formData, `${day}.ranges`).map((index) => ({
        from: getTimeValue(formData, `${day}.ranges.${index}.from`, '08:00'),
        to: getTimeValue(formData, `${day}.ranges.${index}.to`, '16:00'),
    })),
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
    ranges,
}: AvailabilityWeeklyFormData[DayOfWeek]): DayAvailability =>
    enabled ? { enabled: true, ranges } : { enabled: false, ranges: [] };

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

export const getWeeklyAvailabilityInput = (
    formData: FormData,
): ValidationResult<AvailabilityMutationInput> => {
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

    return {
        success: true,
        data: {
            schoolUuid: parsed.data.schoolUuid,
            payload: { weeklyAvailability: toWeeklyAvailability(parsed.data) },
        },
    };
};

export const getDateExceptionsAvailabilityInput = (
    formData: FormData,
): ValidationResult<AvailabilityMutationInput> => {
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

    return {
        success: true,
        data: {
            schoolUuid: parsed.data.schoolUuid,
            payload: { dateExceptions: toDateExceptionsPayload(parsed.data) },
        },
    };
};

export const getCreateDateExceptionsInput = (
    formData: FormData,
): ValidationResult<AvailabilityDateExceptionCreateInput> => {
    const input = buildDateExceptionsInput(formData);
    if (!input.schoolUuid) {
        return {
            success: false,
            message: 'Brakuje identyfikatora szkoły.',
        };
    }

    const parsed = availabilityDateExceptionsFormSchema.safeParse(input);

    if (!parsed.success || parsed.data.exceptions.length === 0) {
        return {
            success: false,
            message: 'Nieprawidłowy zakres wyjątków dostępności.',
        };
    }

    return {
        success: true,
        data: {
            schoolUuid: parsed.data.schoolUuid,
            exceptions: toDateExceptionsPayload(parsed.data),
        },
    };
};

export const getDeleteDateExceptionInput = (
    formData: FormData,
): ValidationResult<AvailabilityDateExceptionDeleteInput> => {
    const schoolUuid = getStringValue(formData, 'schoolUuid');
    const exceptionUuids = formData
        .getAll('exceptionUuids')
        .filter((value): value is string => typeof value === 'string')
        .map((value) => value.trim())
        .filter(Boolean);

    if (!schoolUuid) {
        return {
            success: false,
            message: 'Brakuje identyfikatora szkoły.',
        };
    }

    if (exceptionUuids.length === 0) {
        return {
            success: false,
            message: 'Brakuje identyfikatora wyjątku dostępności.',
        };
    }

    return {
        success: true,
        data: { schoolUuid, exceptionUuids },
    };
};
