import type { z } from 'zod';

import type { ValidationResult } from '@/lib/actions';
import { getStringValue } from '@/lib/forms/form-data';
import { toValidationResult } from '@/lib/forms/to-validation-result';

import {
    lessonFieldErrorKeys,
    type LessonFieldErrors,
} from './lesson-action-errors';
import { parseLessonSourceKey } from './lesson-source';
import {
    backdatedLessonScheduleSchema,
    buildLessonDateTimeRange,
    cancelLessonSchema,
    lessonScheduleSchema,
    type BackdatedLessonScheduleFormData,
    type CancelLessonInput,
    type LessonScheduleFormData,
} from './schemas';

interface LessonPayloadBase {
    enrollmentUuid?: string;
    drivingHourBalanceUuid?: string;
    instructorUuid: string;
    vehicleUuid: string;
    category: string;
    startsAt: string;
    endsAt: string;
    topic: string;
    startLocation: string;
    startLocationNote: string;
    extendAvailability?: boolean;
}

interface LessonPayload extends LessonPayloadBase {
    requiresStudentConfirmation?: boolean;
}

// A backdated lesson carries a completion note and never a confirmation request.
interface BackdatedLessonPayload extends LessonPayloadBase {
    completionNote: string;
}

export interface LessonMutationInput {
    schoolSlug: string;
    payload: LessonPayload;
}

const INVALID_LESSON_FORM_MESSAGE = 'Sprawdź wyróżnione pola formularza.';
const lessonFieldErrorKeySet = new Set<string>(lessonFieldErrorKeys);

const hasFieldErrors = (fieldErrors: LessonFieldErrors): boolean =>
    Object.keys(fieldErrors).length > 0;

const buildValidationFailure = <TInput>(
    fieldErrors: LessonFieldErrors,
): ValidationResult<TInput> => ({
    success: false,
    message: INVALID_LESSON_FORM_MESSAGE,
    ...(hasFieldErrors(fieldErrors) ? { fieldErrors } : {}),
});

const getScheduleValidationFailure = <TInput>(
    error: z.ZodError<unknown>,
): ValidationResult<TInput> => {
    const fieldErrors: LessonFieldErrors = {};

    error.issues.forEach((issue) => {
        const [fieldName] = issue.path;
        if (typeof fieldName !== 'string') return;
        if (!lessonFieldErrorKeySet.has(fieldName)) return;

        // fieldName is validated against lessonFieldErrorKeySet above, so the
        // cast to a known LessonFieldErrors key is safe.
        fieldErrors[fieldName as keyof LessonFieldErrors] ??= issue.message;
    });

    return buildValidationFailure(fieldErrors);
};

export interface LessonRescheduleInput extends LessonMutationInput {
    lessonUuid: string;
}

const getBaseScheduleFormInput = (formData: FormData) => ({
    schoolSlug: getStringValue(formData, 'schoolSlug'),
    lessonSourceKey: getStringValue(formData, 'lessonSourceKey'),
    instructorUuid: getStringValue(formData, 'instructorUuid'),
    vehicleUuid: getStringValue(formData, 'vehicleUuid'),
    category: getStringValue(formData, 'category'),
    lessonDate: getStringValue(formData, 'lessonDate'),
    startTime: getStringValue(formData, 'startTime'),
    durationMinutes: getStringValue(formData, 'durationMinutes'),
    topic: getStringValue(formData, 'topic'),
    startLocation: getStringValue(formData, 'startLocation'),
    startLocationNote: getStringValue(formData, 'startLocationNote'),
    extendAvailability: getStringValue(formData, 'extendAvailability'),
});

const buildBasePayload = (
    input: LessonScheduleFormData | BackdatedLessonScheduleFormData,
): LessonPayloadBase | null => {
    const dateTimes = buildLessonDateTimeRange(input);
    if (!dateTimes) return null;

    const source = parseLessonSourceKey(input.lessonSourceKey);
    if (!source) return null;

    return {
        ...(source.type === 'course'
            ? { enrollmentUuid: source.uuid }
            : { drivingHourBalanceUuid: source.uuid }),
        instructorUuid: input.instructorUuid,
        vehicleUuid: input.vehicleUuid,
        category: input.category,
        startsAt: dateTimes.startsAt,
        endsAt: dateTimes.endsAt,
        topic: input.topic,
        startLocation: input.startLocation,
        startLocationNote: input.startLocationNote,
        extendAvailability: input.extendAvailability,
    };
};

const getLessonScheduleFormInput = (formData: FormData) => {
    const lessonUuid = getStringValue(formData, 'lessonUuid');

    return {
        ...getBaseScheduleFormInput(formData),
        ...(lessonUuid ? { lessonUuid } : {}),
        requiresStudentConfirmation: getStringValue(
            formData,
            'requiresStudentConfirmation',
        ),
    };
};

// Every lesson form parses alike; only the schema and the fields its payload adds differ.
const toLessonInput = <
    TData extends LessonScheduleFormData | BackdatedLessonScheduleFormData,
    TExtra,
>(
    parsed: z.ZodSafeParseResult<TData>,
    getExtraPayload: (data: TData) => TExtra,
): ValidationResult<{
    schoolSlug: string;
    payload: LessonPayloadBase & TExtra;
}> => {
    if (!parsed.success) {
        return getScheduleValidationFailure(parsed.error);
    }

    const base = buildBasePayload(parsed.data);
    if (!base) {
        return buildValidationFailure({
            lessonSourceKey: 'Wybierz poprawnego kursanta albo saldo godzin.',
        });
    }

    return {
        success: true,
        data: {
            schoolSlug: parsed.data.schoolSlug,
            payload: { ...base, ...getExtraPayload(parsed.data) },
        },
    };
};

const getConfirmationPayload = ({
    requiresStudentConfirmation,
}: LessonScheduleFormData) => ({ requiresStudentConfirmation });

export const getCreateLessonInput = (
    formData: FormData,
): ValidationResult<LessonMutationInput> =>
    toLessonInput(
        lessonScheduleSchema.safeParse(getLessonScheduleFormInput(formData)),
        getConfirmationPayload,
    );

export const getRescheduleLessonInput = (
    formData: FormData,
): ValidationResult<LessonRescheduleInput> => {
    const parsed = lessonScheduleSchema.safeParse(
        getLessonScheduleFormInput(formData),
    );
    const result = toLessonInput(parsed, getConfirmationPayload);
    if (!result.success) return result;

    const lessonUuid = parsed.data?.lessonUuid;
    if (!lessonUuid) {
        return buildValidationFailure({
            lessonUuid: 'Nie można ustalić lekcji do przełożenia.',
        });
    }

    return { success: true, data: { ...result.data, lessonUuid } };
};

export interface BackdatedLessonMutationInput {
    schoolSlug: string;
    payload: BackdatedLessonPayload;
}

const getBackdatedLessonScheduleFormInput = (formData: FormData) => ({
    ...getBaseScheduleFormInput(formData),
    completionNote: getStringValue(formData, 'completionNote'),
});

export const getCreateBackdatedLessonInput = (
    formData: FormData,
): ValidationResult<BackdatedLessonMutationInput> =>
    toLessonInput(
        backdatedLessonScheduleSchema.safeParse(
            getBackdatedLessonScheduleFormInput(formData),
        ),
        ({ completionNote }) => ({ completionNote }),
    );

export const getCancelLessonInput = (
    formData: FormData,
): ValidationResult<CancelLessonInput> => {
    const parsed = cancelLessonSchema.safeParse({
        schoolSlug: getStringValue(formData, 'schoolSlug'),
        lessonUuid: getStringValue(formData, 'lessonUuid'),
        reason: getStringValue(formData, 'reason'),
    });

    return toValidationResult(parsed);
};
