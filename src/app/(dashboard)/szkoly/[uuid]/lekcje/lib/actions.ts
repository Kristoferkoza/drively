'use server';

import {
    createMutationAction,
    responseSucceeded,
    runMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import { api } from '@/server';
import type { FormState } from '@/types/formState';

interface LessonFieldErrors {
    enrollmentUuid?: string;
    instructorUuid?: string;
    vehicleUuid?: string;
    startsAt?: string;
    endsAt?: string;
    practiceUnits?: string;
}

export interface LessonFormState extends FormState {
    fieldErrors?: LessonFieldErrors;
}

interface LessonPayload {
    enrollmentUuid: string;
    instructorUuid: string;
    vehicleUuid: string;
    category: string;
    startsAt: string;
    endsAt: string;
    practiceUnits: number;
}

interface LessonMutationInput {
    schoolUuid: string;
    payload: LessonPayload;
}

interface LessonRescheduleInput extends LessonMutationInput {
    lessonUuid: string;
}

interface LessonCancelInput {
    schoolUuid: string;
    lessonUuid: string;
    reason: string;
}

const getLessonPaths = (schoolUuid: string) => [
    '/moje-kursy',
    `/szkoly/${schoolUuid}`,
    `/szkoly/${schoolUuid}/lekcje/nadchodzace`,
    `/szkoly/${schoolUuid}/lekcje/przeszle`,
];

const getStringValue = (formData: FormData, name: string): string => {
    const value = formData.get(name);
    return typeof value === 'string' ? value.trim() : '';
};

const getPositiveNumberValue = (
    formData: FormData,
    name: string,
    fallback: number,
): number => {
    const value = Number(getStringValue(formData, name));
    return Number.isFinite(value) && value > 0 ? value : fallback;
};

const padTimePart = (value: number): string => value.toString().padStart(2, '0');

const buildLessonDateTimes = (formData: FormData) => {
    const lessonDate = getStringValue(formData, 'lessonDate');
    const startTime = getStringValue(formData, 'startTime');
    const durationMinutes = getPositiveNumberValue(formData, 'durationMinutes', 90);

    const [hourRaw, minuteRaw] = startTime.split(':');
    const startHour = Number(hourRaw);
    const startMinute = Number(minuteRaw);

    if (
        !lessonDate ||
        !startTime ||
        !Number.isFinite(startHour) ||
        !Number.isFinite(startMinute)
    ) {
        return null;
    }

    const startTotalMinutes = startHour * 60 + startMinute;
    const endTotalMinutes = startTotalMinutes + durationMinutes;
    if (endTotalMinutes >= 24 * 60) return null;

    const endHour = Math.floor(endTotalMinutes / 60);
    const endMinute = endTotalMinutes % 60;

    return {
        startsAt: `${lessonDate}T${padTimePart(startHour)}:${padTimePart(startMinute)}:00`,
        endsAt: `${lessonDate}T${padTimePart(endHour)}:${padTimePart(endMinute)}:00`,
    };
};

const buildLessonPayload = (formData: FormData): LessonPayload | null => {
    const dateTimes = buildLessonDateTimes(formData);
    if (!dateTimes) return null;

    return {
        enrollmentUuid: getStringValue(formData, 'enrollmentUuid'),
        instructorUuid: getStringValue(formData, 'instructorUuid'),
        vehicleUuid: getStringValue(formData, 'vehicleUuid'),
        category: getStringValue(formData, 'category'),
        startsAt: dateTimes.startsAt,
        endsAt: dateTimes.endsAt,
        practiceUnits: getPositiveNumberValue(formData, 'practiceUnits', 1),
    };
};

interface LessonConflictError {
    field: string;
    message: string;
}

const isLessonConflictError = (value: unknown): value is LessonConflictError => {
    if (!value || typeof value !== 'object') return false;

    const maybeConflict = value as Partial<LessonConflictError>;
    return (
        typeof maybeConflict.field === 'string' &&
        typeof maybeConflict.message === 'string'
    );
};

const withLessonFieldError = (
    fieldErrors: LessonFieldErrors,
    field: string,
    message: string,
): LessonFieldErrors => {
    switch (field) {
        case 'enrollmentUuid':
            return { ...fieldErrors, enrollmentUuid: message };
        case 'instructorUuid':
            return { ...fieldErrors, instructorUuid: message };
        case 'vehicleUuid':
            return { ...fieldErrors, vehicleUuid: message };
        case 'startsAt':
            return { ...fieldErrors, startsAt: message };
        case 'endsAt':
            return { ...fieldErrors, endsAt: message };
        case 'practiceUnits':
            return { ...fieldErrors, practiceUnits: message };
        default:
            return fieldErrors;
    }
};

const getLessonErrorState = async (
    response: Response,
    fallback: string,
): Promise<LessonFormState> => {
    try {
        const raw = await response.json();
        const detail = raw?.detail;
        if (typeof detail === 'string') {
            return { success: false, message: detail };
        }

        const fields = raw?.fields;
        if (typeof fields === 'string') {
            return { success: false, message: fields };
        }

        const conflicts = raw?.conflicts;
        if (Array.isArray(conflicts) && conflicts.length > 0) {
            let fieldErrors: LessonFieldErrors = {};
            const messages: string[] = [];

            for (const conflict of conflicts) {
                if (typeof conflict === 'string') {
                    messages.push(conflict);
                    continue;
                }

                if (!isLessonConflictError(conflict)) continue;

                fieldErrors = withLessonFieldError(
                    fieldErrors,
                    conflict.field,
                    conflict.message,
                );
                messages.push(conflict.message);
            }

            return {
                success: false,
                message: messages.length ? messages.join(' ') : fallback,
                fieldErrors,
            };
        }
    } catch {
        return { success: false, message: fallback };
    }

    return { success: false, message: fallback };
};

const getCreateLessonInput = (
    formData: FormData,
): ValidationResult<LessonMutationInput> => {
    const schoolUuid = getStringValue(formData, 'schoolUuid');
    const payload = buildLessonPayload(formData);
    if (!schoolUuid || !payload) return { success: false };

    return { success: true, data: { schoolUuid, payload } };
};

const getRescheduleLessonInput = (
    formData: FormData,
): ValidationResult<LessonRescheduleInput> => {
    const schoolUuid = getStringValue(formData, 'schoolUuid');
    const lessonUuid = getStringValue(formData, 'lessonUuid');
    const payload = buildLessonPayload(formData);
    if (!schoolUuid || !lessonUuid || !payload) return { success: false };

    return { success: true, data: { schoolUuid, lessonUuid, payload } };
};

const getCancelLessonInput = (
    formData: FormData,
): ValidationResult<LessonCancelInput> => {
    const schoolUuid = getStringValue(formData, 'schoolUuid');
    const lessonUuid = getStringValue(formData, 'lessonUuid');
    const reason = getStringValue(formData, 'reason');
    if (!schoolUuid || !lessonUuid || !reason) return { success: false };

    return { success: true, data: { schoolUuid, lessonUuid, reason } };
};

export const createLessonAction = createMutationAction<
    LessonMutationInput,
    Response,
    LessonFormState
>({
    parse: getCreateLessonInput,
    mutate: ({ schoolUuid, payload }) =>
        api.post(`/api/v1/schools/memberships/${schoolUuid}/lessons/`, payload),
    isSuccess: responseSucceeded,
    failure: ({ result }) =>
        getLessonErrorState(result, 'Nie udało się zaplanować lekcji.'),
    revalidate: ({ input }) => getLessonPaths(input.schoolUuid),
    success: () => ({
        success: true,
        message: 'Lekcja została zaplanowana.',
    }),
    invalidMessage: 'Uzupełnij poprawnie dane lekcji.',
    errorMessage: 'Nie udało się zaplanować lekcji.',
    logLabel: 'createLessonAction',
});

export const rescheduleLessonAction = createMutationAction<
    LessonRescheduleInput,
    Response,
    LessonFormState
>({
    parse: getRescheduleLessonInput,
    mutate: ({ schoolUuid, lessonUuid, payload }) =>
        api.patch(
            `/api/v1/schools/memberships/${schoolUuid}/lessons/${lessonUuid}/`,
            payload,
        ),
    isSuccess: responseSucceeded,
    failure: ({ result }) =>
        getLessonErrorState(result, 'Nie udało się zmienić terminu lekcji.'),
    revalidate: ({ input }) => getLessonPaths(input.schoolUuid),
    success: () => ({
        success: true,
        message: 'Termin lekcji został zmieniony.',
    }),
    invalidMessage: 'Uzupełnij poprawnie dane lekcji.',
    errorMessage: 'Nie udało się zmienić terminu lekcji.',
    logLabel: 'rescheduleLessonAction',
});

export const cancelLessonAction = createMutationAction<LessonCancelInput, Response>({
    parse: getCancelLessonInput,
    mutate: ({ schoolUuid, lessonUuid, reason }) =>
        api.post(
            `/api/v1/schools/memberships/${schoolUuid}/lessons/${lessonUuid}/cancel/`,
            { reason },
        ),
    isSuccess: responseSucceeded,
    failure: ({ result }) =>
        getLessonErrorState(result, 'Nie udało się odwołać lekcji.'),
    revalidate: ({ input }) => getLessonPaths(input.schoolUuid),
    success: () => ({
        success: true,
        message: 'Lekcja została odwołana.',
    }),
    invalidMessage: 'Podaj powód odwołania lekcji.',
    errorMessage: 'Nie udało się odwołać lekcji.',
    logLabel: 'cancelLessonAction',
});

export const completeLessonAction = async (
    schoolUuid: string,
    lessonUuid: string,
): Promise<FormState> => {
    return runMutationAction({
        mutate: () =>
            api.post(
                `/api/v1/schools/memberships/${schoolUuid}/lessons/${lessonUuid}/complete/`,
            ),
        isSuccess: responseSucceeded,
        revalidate: () => getLessonPaths(schoolUuid),
        success: () => ({
            success: true,
            message: 'Lekcja została oznaczona jako zakończona.',
        }),
        errorMessage: 'Nie udało się oznaczyć lekcji jako zakończonej.',
        logLabel: 'completeLessonAction',
    });
};
