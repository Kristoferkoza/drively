'use server';

import { revalidatePath } from 'next/cache';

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

const revalidateLessonPages = (schoolUuid: string) => {
    revalidatePath('/moje-kursy');
    revalidatePath(`/szkoly/${schoolUuid}`);
    revalidatePath(`/szkoly/${schoolUuid}/lekcje/nadchodzace`);
    revalidatePath(`/szkoly/${schoolUuid}/lekcje/przeszle`);
};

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

    if (!lessonDate || !startTime || !Number.isFinite(startHour) || !Number.isFinite(startMinute)) {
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

const buildLessonPayload = (formData: FormData) => {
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

export const createLessonAction = async (
    _state: LessonFormState,
    formData: FormData,
): Promise<LessonFormState> => {
    const schoolUuid = getStringValue(formData, 'schoolUuid');
    const payload = buildLessonPayload(formData);
    if (!schoolUuid || !payload) {
        return {
            success: false,
            message: 'Uzupełnij poprawnie dane lekcji.',
        };
    }

    try {
        const response = await api.post(
            `/api/v1/schools/memberships/${schoolUuid}/lessons/`,
            payload,
        );

        if (!response.ok) {
            return getLessonErrorState(
                response,
                'Nie udało się zaplanować lekcji.',
            );
        }

        revalidateLessonPages(schoolUuid);
        return {
            success: true,
            message: 'Lekcja została zaplanowana.',
        };
    } catch (error) {
        console.error('[createLessonAction] API error:', error);
        return {
            success: false,
            message: 'Nie udało się zaplanować lekcji.',
        };
    }
};

export const rescheduleLessonAction = async (
    _state: LessonFormState,
    formData: FormData,
): Promise<LessonFormState> => {
    const schoolUuid = getStringValue(formData, 'schoolUuid');
    const lessonUuid = getStringValue(formData, 'lessonUuid');
    const payload = buildLessonPayload(formData);
    if (!schoolUuid || !lessonUuid || !payload) {
        return {
            success: false,
            message: 'Uzupełnij poprawnie dane lekcji.',
        };
    }

    try {
        const response = await api.patch(
            `/api/v1/schools/memberships/${schoolUuid}/lessons/${lessonUuid}/`,
            payload,
        );

        if (!response.ok) {
            return getLessonErrorState(
                response,
                'Nie udało się zmienić terminu lekcji.',
            );
        }

        revalidateLessonPages(schoolUuid);
        return {
            success: true,
            message: 'Termin lekcji został zmieniony.',
        };
    } catch (error) {
        console.error('[rescheduleLessonAction] API error:', error);
        return {
            success: false,
            message: 'Nie udało się zmienić terminu lekcji.',
        };
    }
};

export const cancelLessonAction = async (
    _state: FormState,
    formData: FormData,
): Promise<FormState> => {
    const schoolUuid = getStringValue(formData, 'schoolUuid');
    const lessonUuid = getStringValue(formData, 'lessonUuid');
    const reason = getStringValue(formData, 'reason');

    if (!schoolUuid || !lessonUuid || !reason) {
        return {
            success: false,
            message: 'Podaj powód odwołania lekcji.',
        };
    }

    try {
        const response = await api.post(
            `/api/v1/schools/memberships/${schoolUuid}/lessons/${lessonUuid}/cancel/`,
            { reason },
        );

        if (!response.ok) {
            return getLessonErrorState(
                response,
                'Nie udało się odwołać lekcji.',
            );
        }

        revalidateLessonPages(schoolUuid);
        return {
            success: true,
            message: 'Lekcja została odwołana.',
        };
    } catch (error) {
        console.error('[cancelLessonAction] API error:', error);
        return {
            success: false,
            message: 'Nie udało się odwołać lekcji.',
        };
    }
};

export const completeLessonAction = async (
    schoolUuid: string,
    lessonUuid: string,
): Promise<FormState> => {
    try {
        const response = await api.post(
            `/api/v1/schools/memberships/${schoolUuid}/lessons/${lessonUuid}/complete/`,
        );

        if (!response.ok) {
            return {
                success: false,
                message: 'Nie udało się oznaczyć lekcji jako zakończonej.',
            };
        }

        revalidateLessonPages(schoolUuid);

        return {
            success: true,
            message: 'Lekcja została oznaczona jako zakończona.',
        };
    } catch (error) {
        console.error('[completeLessonAction] API error:', error);
        return {
            success: false,
            message: 'Nie udało się oznaczyć lekcji jako zakończonej.',
        };
    }
};
