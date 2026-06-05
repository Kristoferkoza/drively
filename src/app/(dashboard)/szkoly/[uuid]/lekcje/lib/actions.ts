'use server';

import {
    createMutationAction,
    responseSucceeded,
    runMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import { parseApiErrorResponse, parseApiFieldErrors } from '@/lib/api-errors';
import { myCourseRoutes, schoolRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';

import {
    buildLessonDateTimeRange,
    cancelLessonSchema,
    lessonScheduleSchema,
    type CancelLessonInput,
    type LessonScheduleFormData,
} from './schemas';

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

const getLessonPaths = (schoolUuid: string) => [
    myCourseRoutes.list.format(),
    schoolRoutes.dashboard.format({ schoolUuid }),
    schoolRoutes.lessonTab.format({ schoolUuid, tab: 'nadchodzace' }),
    schoolRoutes.lessonTab.format({ schoolUuid, tab: 'przeszle' }),
];

const getStringValue = (formData: FormData, name: string): string => {
    const value = formData.get(name);
    return typeof value === 'string' ? value.trim() : '';
};

type LessonFieldName = keyof LessonFieldErrors;

const LESSON_FIELD_MAP: Record<string, LessonFieldName> = {
    enrollmentUuid: 'enrollmentUuid',
    enrollment: 'enrollmentUuid',
    instructorUuid: 'instructorUuid',
    instructor: 'instructorUuid',
    vehicleUuid: 'vehicleUuid',
    vehicle: 'vehicleUuid',
    startsAt: 'startsAt',
    starts_at: 'startsAt',
    start: 'startsAt',
    endsAt: 'endsAt',
    ends_at: 'endsAt',
    end: 'endsAt',
    practiceUnits: 'practiceUnits',
    practice_units: 'practiceUnits',
};

const getLessonErrorState = async (
    response: Response,
    fallback: string,
): Promise<LessonFormState> => {
    const error = await parseApiErrorResponse(response, fallback);
    const fieldErrors = parseApiFieldErrors<LessonFieldName>(
        error.raw,
        LESSON_FIELD_MAP,
    );

    return {
        success: false,
        message: error.message,
        ...(Object.keys(fieldErrors).length > 0 ? { fieldErrors } : {}),
    };
};

const getLessonScheduleFormInput = (formData: FormData) => {
    const lessonUuid = getStringValue(formData, 'lessonUuid');

    return {
        schoolUuid: getStringValue(formData, 'schoolUuid'),
        ...(lessonUuid ? { lessonUuid } : {}),
        enrollmentUuid: getStringValue(formData, 'enrollmentUuid'),
        instructorUuid: getStringValue(formData, 'instructorUuid'),
        vehicleUuid: getStringValue(formData, 'vehicleUuid'),
        category: getStringValue(formData, 'category'),
        lessonDate: getStringValue(formData, 'lessonDate'),
        startTime: getStringValue(formData, 'startTime'),
        durationMinutes: getStringValue(formData, 'durationMinutes'),
        practiceUnits: getStringValue(formData, 'practiceUnits'),
    };
};

const buildLessonPayload = (
    input: LessonScheduleFormData,
): LessonPayload | null => {
    const dateTimes = buildLessonDateTimeRange(input);
    if (!dateTimes) return null;

    return {
        enrollmentUuid: input.enrollmentUuid,
        instructorUuid: input.instructorUuid,
        vehicleUuid: input.vehicleUuid,
        category: input.category,
        startsAt: dateTimes.startsAt,
        endsAt: dateTimes.endsAt,
        practiceUnits: input.practiceUnits,
    };
};

const getCreateLessonInput = (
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

const getRescheduleLessonInput = (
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

const getCancelLessonInput = (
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

export const createLessonAction = createMutationAction<
    LessonMutationInput,
    Response,
    LessonFormState
>({
    parse: getCreateLessonInput,
    mutate: ({ schoolUuid, payload }) =>
        api.post(
            schoolsApiPaths.membershipLessons.format({ schoolUuid }),
            payload,
        ),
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
            schoolsApiPaths.membershipLesson.format({
                schoolUuid,
                lessonUuid,
            }),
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

export const cancelLessonAction = createMutationAction<
    CancelLessonInput,
    Response
>({
    parse: getCancelLessonInput,
    mutate: ({ schoolUuid, lessonUuid, reason }) =>
        api.post(
            schoolsApiPaths.membershipLessonCancel.format({
                schoolUuid,
                lessonUuid,
            }),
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
                schoolsApiPaths.membershipLessonComplete.format({
                    schoolUuid,
                    lessonUuid,
                }),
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
