'use server';

import { createMutationAction, responseSucceeded } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import {
    rawAvailabilityChangePreviewSchema,
    type AvailabilityChangePreview,
} from '@/lib/availability';
import { isPreferredLessonDurationMinutes } from '@/lib/lesson/preferred-lesson-duration';
import { schoolRoutes } from '@/lib/routes/schools';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';

import { createAvailabilityAction } from './availability-action-factory';
import {
    getCreateDateExceptionsInput,
    getDateExceptionsAvailabilityInput,
    getDeleteDateExceptionInput,
    getWeeklyAvailabilityInput,
} from './availability-payload';
import { getAvailabilityPaths } from './availability-revalidation';

type AvailabilityPreviewState =
    | { success: true; preview: AvailabilityChangePreview }
    | { success: false; message: string };

interface InstructorPreferredLessonDurationInput {
    schoolUuid: string;
    instructorUuid?: string;
    preferredLessonDurationMinutes: 60 | 90 | 120;
}

const AVAILABILITY_PREVIEW_ERROR_MESSAGE =
    'Nie udało się przygotować podglądu zmiany dostępności.';
const CREATE_DATE_EXCEPTION_ERROR_MESSAGE =
    'Nie udało się dodać wyjątku dostępności.';
const DELETE_DATE_EXCEPTION_ERROR_MESSAGE =
    'Nie udało się usunąć wyjątku dostępności.';
const INSTRUCTOR_PREFERENCES_ERROR_MESSAGE =
    'Nie udało się zapisać preferowanej długości zajęć.';

const getInstructorPreferencePaths = (schoolUuid: string) => [
    schoolRoutes.mySchedule.format({ schoolUuid }),
    schoolRoutes.lessonCalendar.format({ schoolUuid }),
];

const getInstructorPreferredLessonDurationInput = (
    formData: FormData,
):
    | { success: true; data: InstructorPreferredLessonDurationInput }
    | { success: false; message: string } => {
    const schoolUuidValue = formData.get('schoolUuid');
    const instructorUuidValue = formData.get('instructorUuid');
    const durationValue = formData.get('preferredLessonDurationMinutes');
    const schoolUuid =
        typeof schoolUuidValue === 'string' ? schoolUuidValue.trim() : '';
    const instructorUuid =
        typeof instructorUuidValue === 'string'
            ? instructorUuidValue.trim()
            : '';
    const preferredLessonDurationMinutes = Number(durationValue);

    if (!schoolUuid) {
        return {
            success: false,
            message: 'Nie udało się rozpoznać szkoły jazdy.',
        };
    }

    if (!isPreferredLessonDurationMinutes(preferredLessonDurationMinutes)) {
        return {
            success: false,
            message:
                'Wybierz preferowaną długość zajęć: 60, 90 albo 120 minut.',
        };
    }

    return {
        success: true,
        data: {
            schoolUuid,
            instructorUuid: instructorUuid || undefined,
            preferredLessonDurationMinutes,
        },
    };
};

const updateMyAvailabilityMutation = createAvailabilityAction({
    parse: getWeeklyAvailabilityInput,
    getEndpoint: (schoolUuid) =>
        schoolsApiPaths.membershipOwnAvailability.format({ schoolUuid }),
    successMessage: 'Dostępność instruktora została zapisana.',
    fallbackErrorMessage: 'Nie udało się zapisać dostępności instruktora.',
    logLabel: 'updateMyAvailabilityAction',
});

const updateInstructorPreferredLessonDurationMutation = createMutationAction<
    InstructorPreferredLessonDurationInput,
    Response
>({
    parse: getInstructorPreferredLessonDurationInput,
    mutate: ({ schoolUuid, ...payload }) =>
        api.patch(
            schoolsApiPaths.membershipCalendarInstructorPreferences.format({
                schoolUuid,
            }),
            payload,
        ),
    isSuccess: responseSucceeded,
    failure: async ({ result }) => ({
        success: false,
        message: await parseApiErrorMessage(
            result,
            INSTRUCTOR_PREFERENCES_ERROR_MESSAGE,
        ),
    }),
    revalidate: ({ input }) => getInstructorPreferencePaths(input.schoolUuid),
    success: ({ input }) => ({
        success: true,
        message: `Preferowana długość zajęć została ustawiona na ${input.preferredLessonDurationMinutes} minut.`,
    }),
    errorMessage: INSTRUCTOR_PREFERENCES_ERROR_MESSAGE,
    logLabel: 'updateInstructorPreferredLessonDurationAction',
});

const updateMyAvailabilityDateExceptionsMutation = createAvailabilityAction({
    parse: getDateExceptionsAvailabilityInput,
    getEndpoint: (schoolUuid) =>
        schoolsApiPaths.membershipOwnAvailability.format({ schoolUuid }),
    successMessage: 'Wyjątki dostępności instruktora zostały zapisane.',
    fallbackErrorMessage:
        'Nie udało się zapisać wyjątków dostępności instruktora.',
    logLabel: 'updateMyAvailabilityDateExceptionsAction',
});

const createMyAvailabilityDateExceptionsMutation = createMutationAction({
    parse: getCreateDateExceptionsInput,
    mutate: async ({ schoolUuid, exceptions }) => {
        let lastResponse: Response | null = null;

        for (const exception of exceptions) {
            const response = await api.post(
                schoolsApiPaths.membershipOwnAvailabilityDateExceptions.format({
                    schoolUuid,
                }),
                exception,
            );

            lastResponse = response;
            if (!response.ok) return response;
        }

        return lastResponse ?? new Response(null, { status: 204 });
    },
    isSuccess: responseSucceeded,
    failure: async ({ result }) => ({
        success: false,
        message: await parseApiErrorMessage(
            result,
            CREATE_DATE_EXCEPTION_ERROR_MESSAGE,
        ),
    }),
    revalidate: ({ input }) => getAvailabilityPaths(input.schoolUuid),
    success: ({ input }) => ({
        success: true,
        message:
            input.exceptions.length > 1
                ? 'Wyjątki dostępności zostały dodane.'
                : 'Wyjątek dostępności został dodany.',
    }),
    errorMessage: CREATE_DATE_EXCEPTION_ERROR_MESSAGE,
    logLabel: 'createMyAvailabilityDateExceptionsAction',
});

const deleteMyAvailabilityDateExceptionMutation = createMutationAction({
    parse: getDeleteDateExceptionInput,
    mutate: async ({ schoolUuid, exceptionUuids }) => {
        let lastResponse: Response | null = null;

        for (const exceptionUuid of exceptionUuids) {
            const response = await api.del(
                schoolsApiPaths.membershipOwnAvailabilityDateException.format({
                    schoolUuid,
                    exceptionUuid,
                }),
            );

            lastResponse = response;
            if (!response.ok) return response;
        }

        return lastResponse ?? new Response(null, { status: 204 });
    },
    isSuccess: responseSucceeded,
    failure: async ({ result }) => ({
        success: false,
        message: await parseApiErrorMessage(
            result,
            DELETE_DATE_EXCEPTION_ERROR_MESSAGE,
        ),
    }),
    revalidate: ({ input }) => getAvailabilityPaths(input.schoolUuid),
    success: ({ input }) => ({
        success: true,
        message:
            input.exceptionUuids.length > 1
                ? 'Zakres niedostępności został usunięty.'
                : 'Wyjątek dostępności został usunięty.',
    }),
    errorMessage: DELETE_DATE_EXCEPTION_ERROR_MESSAGE,
    logLabel: 'deleteMyAvailabilityDateExceptionAction',
});

const updateSchoolAvailabilityMutation = createAvailabilityAction({
    parse: getWeeklyAvailabilityInput,
    getEndpoint: (schoolUuid) =>
        schoolsApiPaths.membershipAvailability.format({ schoolUuid }),
    successMessage: 'Dostępność szkoły została zapisana.',
    fallbackErrorMessage: 'Nie udało się zapisać dostępności szkoły.',
    logLabel: 'updateSchoolAvailabilityAction',
});

const updateSchoolAvailabilityDateExceptionsMutation = createAvailabilityAction(
    {
        parse: getDateExceptionsAvailabilityInput,
        getEndpoint: (schoolUuid) =>
            schoolsApiPaths.membershipAvailability.format({ schoolUuid }),
        successMessage: 'Wyjątki dostępności szkoły zostały zapisane.',
        fallbackErrorMessage:
            'Nie udało się zapisać wyjątków dostępności szkoły.',
        logLabel: 'updateSchoolAvailabilityDateExceptionsAction',
    },
);

export const updateMyAvailabilityAction = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> => updateMyAvailabilityMutation(previousState, formData);

export const updateInstructorPreferredLessonDurationAction = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> =>
    updateInstructorPreferredLessonDurationMutation(previousState, formData);

export const updateMyAvailabilityDateExceptionsAction = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> =>
    updateMyAvailabilityDateExceptionsMutation(previousState, formData);

export const createMyAvailabilityDateExceptionsAction = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> =>
    createMyAvailabilityDateExceptionsMutation(previousState, formData);

export const deleteMyAvailabilityDateExceptionAction = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> =>
    deleteMyAvailabilityDateExceptionMutation(previousState, formData);

export const updateSchoolAvailabilityAction = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> =>
    updateSchoolAvailabilityMutation(previousState, formData);

export const updateSchoolAvailabilityDateExceptionsAction = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> =>
    updateSchoolAvailabilityDateExceptionsMutation(previousState, formData);

export const previewMyAvailabilityDateExceptionsAction = async (
    formData: FormData,
): Promise<AvailabilityPreviewState> => {
    const validation = getDateExceptionsAvailabilityInput(formData);
    if (!validation.success) {
        return {
            success: false,
            message: validation.message ?? 'Nieprawidłowy zakres dostępności.',
        };
    }

    const { schoolUuid, payload } = validation.data;

    try {
        const response = await api.post(
            schoolsApiPaths.membershipOwnAvailabilityPreview.format({
                schoolUuid,
            }),
            payload,
        );

        if (!response.ok) {
            return {
                success: false,
                message: await parseApiErrorMessage(
                    response,
                    AVAILABILITY_PREVIEW_ERROR_MESSAGE,
                ),
            };
        }

        const parsed = rawAvailabilityChangePreviewSchema.safeParse(
            await response.json(),
        );
        if (!parsed.success) {
            console.error(
                '[previewMyAvailabilityDateExceptionsAction] Invalid preview response:',
                parsed.error.flatten(),
            );
            return {
                success: false,
                message: AVAILABILITY_PREVIEW_ERROR_MESSAGE,
            };
        }

        return { success: true, preview: parsed.data };
    } catch (error) {
        console.error(
            '[previewMyAvailabilityDateExceptionsAction] API error:',
            error,
        );
        return {
            success: false,
            message: AVAILABILITY_PREVIEW_ERROR_MESSAGE,
        };
    }
};
