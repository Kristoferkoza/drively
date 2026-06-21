import type { z } from 'zod';

import type { ValidationResult } from '@/lib/actions';

import {
    lessonFieldErrorKeys,
    type LessonFieldErrors,
} from './lesson-action-errors';
import { parseLessonSourceKey } from './lesson-source';
import {
    buildLessonDateTimeRange,
    cancelLessonSchema,
    lessonScheduleSchema,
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
}

export interface LessonMutationInput {
    schoolUuid: string;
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

const assignLessonFieldError = (
    fieldErrors: LessonFieldErrors,
    fieldName: string,
    message: string,
): void => {
    switch (fieldName) {
        case 'schoolUuid':
            fieldErrors.schoolUuid ??= message;
            break;
        case 'lessonUuid':
            fieldErrors.lessonUuid ??= message;
            break;
        case 'lessonSourceKey':
            fieldErrors.lessonSourceKey ??= message;
            break;
        case 'enrollmentUuid':
            fieldErrors.enrollmentUuid ??= message;
            break;
        case 'drivingHourBalanceUuid':
            fieldErrors.drivingHourBalanceUuid ??= message;
            break;
        case 'instructorUuid':
            fieldErrors.instructorUuid ??= message;
            break;
        case 'vehicleUuid':
            fieldErrors.vehicleUuid ??= message;
            break;
        case 'category':
            fieldErrors.category ??= message;
            break;
        case 'lessonDate':
            fieldErrors.lessonDate ??= message;
            break;
        case 'startTime':
            fieldErrors.startTime ??= message;
            break;
        case 'startsAt':
            fieldErrors.startsAt ??= message;
            break;
        case 'durationMinutes':
            fieldErrors.durationMinutes ??= message;
            break;
        case 'endsAt':
            fieldErrors.endsAt ??= message;
            break;
        case 'practiceUnits':
            fieldErrors.practiceUnits ??= message;
            break;
        case 'topic':
            fieldErrors.topic ??= message;
            break;
        case 'startLocation':
            fieldErrors.startLocation ??= message;
            break;
        case 'startLocationNote':
            fieldErrors.startLocationNote ??= message;
            break;
        case 'requiresStudentConfirmation':
            fieldErrors.requiresStudentConfirmation ??= message;
            break;
    }
};

const getScheduleValidationFailure = <TInput>(
    error: z.ZodError<unknown>,
): ValidationResult<TInput> => {
    const fieldErrors: LessonFieldErrors = {};

    error.issues.forEach((issue) => {
        const [fieldName] = issue.path;
        if (typeof fieldName !== 'string') return;
        if (!lessonFieldErrorKeySet.has(fieldName)) return;

        assignLessonFieldError(fieldErrors, fieldName, issue.message);
    });

    return buildValidationFailure(fieldErrors);
};

export interface LessonRescheduleInput extends LessonMutationInput {
    lessonUuid: string;
}

const getStringValue = (formData: FormData, name: string): string => {
    const value = formData.get(name);
    return typeof value === 'string' ? value.trim() : '';
};

const getLessonScheduleFormInput = (formData: FormData) => {
    const lessonUuid = getStringValue(formData, 'lessonUuid');

    return {
        schoolUuid: getStringValue(formData, 'schoolUuid'),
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
        data: { schoolUuid: parsed.data.schoolUuid, payload },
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
            schoolUuid: parsed.data.schoolUuid,
            lessonUuid: parsed.data.lessonUuid,
            payload,
        },
    };
};

export const getCancelLessonInput = (
    formData: FormData,
): ValidationResult<CancelLessonInput> => {
    const parsed = cancelLessonSchema.safeParse({
        schoolUuid: getStringValue(formData, 'schoolUuid'),
        lessonUuid: getStringValue(formData, 'lessonUuid'),
        reason: getStringValue(formData, 'reason'),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};
