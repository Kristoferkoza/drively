import type { ValidationResult } from '@/lib/actions';
import {
    getBooleanValue,
    getFormArrayIndexes,
    getStringValue,
} from '@/lib/forms/form-data';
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
} from './schemas/availability';

interface AvailabilityMutationInput {
    schoolSlug: string;
    payload: Record<string, unknown>;
}

interface AvailabilityDateExceptionCreateInput {
    schoolSlug: string;
    exceptions: AvailabilityDateExceptionPayload[];
}

interface AvailabilityDateExceptionDeleteInput {
    schoolSlug: string;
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

const getTimeValue = (
    formData: FormData,
    name: string,
    fallback: string,
): string => getStringValue(formData, name) || fallback;

const buildAvailabilityDayInput = (formData: FormData, day: DayOfWeek) => ({
    enabled: getBooleanValue(formData, `${day}.enabled`),
    ranges: getFormArrayIndexes(formData, `${day}.ranges`).map((index) => ({
        from: getTimeValue(formData, `${day}.ranges.${index}.from`, '08:00'),
        to: getTimeValue(formData, `${day}.ranges.${index}.to`, '16:00'),
    })),
});

const buildWeeklyAvailabilityInput = (formData: FormData) => ({
    schoolSlug: getStringValue(formData, 'schoolSlug'),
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
    schoolSlug: getStringValue(formData, 'schoolSlug'),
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
    if (!input.schoolSlug) {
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
            schoolSlug: parsed.data.schoolSlug,
            payload: { weeklyAvailability: toWeeklyAvailability(parsed.data) },
        },
    };
};

export const getDateExceptionsAvailabilityInput = (
    formData: FormData,
): ValidationResult<AvailabilityMutationInput> => {
    const input = buildDateExceptionsInput(formData);
    if (!input.schoolSlug) {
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
            schoolSlug: parsed.data.schoolSlug,
            payload: { dateExceptions: toDateExceptionsPayload(parsed.data) },
        },
    };
};

export const getCreateDateExceptionsInput = (
    formData: FormData,
): ValidationResult<AvailabilityDateExceptionCreateInput> => {
    const input = buildDateExceptionsInput(formData);
    if (!input.schoolSlug) {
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
            schoolSlug: parsed.data.schoolSlug,
            exceptions: toDateExceptionsPayload(parsed.data),
        },
    };
};

export const getDeleteDateExceptionInput = (
    formData: FormData,
): ValidationResult<AvailabilityDateExceptionDeleteInput> => {
    const schoolSlug = getStringValue(formData, 'schoolSlug');
    const exceptionUuids = formData
        .getAll('exceptionUuids')
        .filter((value): value is string => typeof value === 'string')
        .map((value) => value.trim())
        .filter(Boolean);

    if (!schoolSlug) {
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
        data: { schoolSlug, exceptionUuids },
    };
};
