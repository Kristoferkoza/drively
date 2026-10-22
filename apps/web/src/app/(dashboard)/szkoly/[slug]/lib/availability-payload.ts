import type { z } from 'zod';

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

const MISSING_SCHOOL_MESSAGE = 'Brakuje identyfikatora szkoły.';
const INVALID_DATE_EXCEPTIONS_MESSAGE =
    'Nieprawidłowy zakres wyjątków dostępności.';

// The school is checked before the schema, so a form without one is not
// reported as a bad range.
const parseForSchool = <TData>(
    schoolSlug: string,
    parse: () => z.ZodSafeParseResult<TData>,
    invalidMessage: string,
): ValidationResult<TData> => {
    if (!schoolSlug) return { success: false, message: MISSING_SCHOOL_MESSAGE };

    const parsed = parse();
    return parsed.success
        ? { success: true, data: parsed.data }
        : { success: false, message: invalidMessage };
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

const parseDateExceptions = (formData: FormData) => {
    const input = buildDateExceptionsInput(formData);
    return parseForSchool(
        input.schoolSlug,
        () => availabilityDateExceptionsFormSchema.safeParse(input),
        INVALID_DATE_EXCEPTIONS_MESSAGE,
    );
};

export const getWeeklyAvailabilityInput = (
    formData: FormData,
): ValidationResult<AvailabilityMutationInput> => {
    const input = buildWeeklyAvailabilityInput(formData);
    const validation = parseForSchool(
        input.schoolSlug,
        () => availabilityWeeklyFormSchema.safeParse(input),
        'Nieprawidłowy zakres dostępności.',
    );
    if (!validation.success) return validation;

    return {
        success: true,
        data: {
            schoolSlug: validation.data.schoolSlug,
            payload: {
                weeklyAvailability: toWeeklyAvailability(validation.data),
            },
        },
    };
};

export const getDateExceptionsAvailabilityInput = (
    formData: FormData,
): ValidationResult<AvailabilityMutationInput> => {
    const validation = parseDateExceptions(formData);
    if (!validation.success) return validation;

    return {
        success: true,
        data: {
            schoolSlug: validation.data.schoolSlug,
            payload: {
                dateExceptions: toDateExceptionsPayload(validation.data),
            },
        },
    };
};

export const getCreateDateExceptionsInput = (
    formData: FormData,
): ValidationResult<AvailabilityDateExceptionCreateInput> => {
    const validation = parseDateExceptions(formData);
    if (!validation.success) return validation;
    if (validation.data.exceptions.length === 0) {
        return { success: false, message: INVALID_DATE_EXCEPTIONS_MESSAGE };
    }

    return {
        success: true,
        data: {
            schoolSlug: validation.data.schoolSlug,
            exceptions: toDateExceptionsPayload(validation.data),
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

    if (!schoolSlug) return { success: false, message: MISSING_SCHOOL_MESSAGE };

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
