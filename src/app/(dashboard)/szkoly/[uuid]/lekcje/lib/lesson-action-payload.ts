import type { ValidationResult } from '@/lib/actions';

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
    if (!parsed.success) return { success: false };

    const payload = buildLessonPayload(parsed.data);
    if (!payload) return { success: false };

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
    if (!parsed.success || !parsed.data.lessonUuid) return { success: false };

    const payload = buildLessonPayload(parsed.data);
    if (!payload) return { success: false };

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
