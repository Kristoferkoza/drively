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

interface LessonPayload {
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
    requiresStudentConfirmation?: boolean;
    extendAvailability?: boolean;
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
    ...(hasFieldErrors(fieldErrors)
        ? { fieldErrors: fieldErrors as Record<string, string> }
        : {}),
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

const getLessonScheduleFormInput = (formData: FormData) => {
    const lessonUuid = getStringValue(formData, 'lessonUuid');

    return {
        schoolSlug: getStringValue(formData, 'schoolSlug'),
        ...(lessonUuid ? { lessonUuid } : {}),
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
        requiresStudentConfirmation: getStringValue(
            formData,
            'requiresStudentConfirmation',
        ),
        extendAvailability: getStringValue(formData, 'extendAvailability'),
    };
};

const buildLessonPayload = (
    input: LessonScheduleFormData,
): LessonPayload | null => {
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
        requiresStudentConfirmation: input.requiresStudentConfirmation,
        extendAvailability: input.extendAvailability,
    };
};

export const getCreateLessonInput = (
    formData: FormData,
): ValidationResult<LessonMutationInput> => {
    const parsed = lessonScheduleSchema.safeParse(
        getLessonScheduleFormInput(formData),
    );
    if (!parsed.success) {
        return getScheduleValidationFailure(parsed.error);
    }

    const payload = buildLessonPayload(parsed.data);
    if (!payload) {
        return buildValidationFailure({
            lessonSourceKey: 'Wybierz poprawnego kursanta albo saldo godzin.',
        });
    }

    return {
        success: true,
        data: { schoolSlug: parsed.data.schoolSlug, payload },
    };
};

export const getRescheduleLessonInput = (
    formData: FormData,
): ValidationResult<LessonRescheduleInput> => {
    const parsed = lessonScheduleSchema.safeParse(
        getLessonScheduleFormInput(formData),
    );
    if (!parsed.success) {
        return getScheduleValidationFailure(parsed.error);
    }
    if (!parsed.data.lessonUuid) {
        return buildValidationFailure({
            lessonUuid: 'Nie można ustalić lekcji do przełożenia.',
        });
    }

    const payload = buildLessonPayload(parsed.data);
    if (!payload) {
        return buildValidationFailure({
            lessonSourceKey: 'Wybierz poprawnego kursanta albo saldo godzin.',
        });
    }

    return {
        success: true,
        data: {
            schoolSlug: parsed.data.schoolSlug,
            lessonUuid: parsed.data.lessonUuid,
            payload,
        },
    };
};

interface BackdatedLessonPayload {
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
    completionNote: string;
    extendAvailability?: boolean;
}

export interface BackdatedLessonMutationInput {
    schoolSlug: string;
    payload: BackdatedLessonPayload;
}

const getBackdatedLessonScheduleFormInput = (formData: FormData) => ({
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
    completionNote: getStringValue(formData, 'completionNote'),
    extendAvailability: getStringValue(formData, 'extendAvailability'),
});

const buildBackdatedLessonPayload = (
    input: BackdatedLessonScheduleFormData,
): BackdatedLessonPayload | null => {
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
        completionNote: input.completionNote,
        extendAvailability: input.extendAvailability,
    };
};

export const getCreateBackdatedLessonInput = (
    formData: FormData,
): ValidationResult<BackdatedLessonMutationInput> => {
    const parsed = backdatedLessonScheduleSchema.safeParse(
        getBackdatedLessonScheduleFormInput(formData),
    );
    if (!parsed.success) {
        return getScheduleValidationFailure(parsed.error);
    }

    const payload = buildBackdatedLessonPayload(parsed.data);
    if (!payload) {
        return buildValidationFailure({
            lessonSourceKey: 'Wybierz poprawnego kursanta albo saldo godzin.',
        });
    }

    return {
        success: true,
        data: { schoolSlug: parsed.data.schoolSlug, payload },
    };
};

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
