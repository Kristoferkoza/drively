'use server';

import { createMutationAction, responseSucceeded } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import {
    rawAvailabilityChangePreviewSchema,
    type AvailabilityChangePreview,
} from '@/lib/availability';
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

const AVAILABILITY_PREVIEW_ERROR_MESSAGE =
    'Nie udało się przygotować podglądu zmiany dostępności.';
const CREATE_DATE_EXCEPTION_ERROR_MESSAGE =
    'Nie udało się dodać wyjątku dostępności.';
const DELETE_DATE_EXCEPTION_ERROR_MESSAGE =
    'Nie udało się usunąć wyjątku dostępności.';

const updateMyAvailabilityMutation = createAvailabilityAction({
    parse: getWeeklyAvailabilityInput,
    getEndpoint: (schoolUuid) =>
        schoolsApiPaths.membershipOwnAvailability.format({ schoolUuid }),
    successMessage: 'Dostępność instruktora została zapisana.',
    fallbackErrorMessage: 'Nie udało się zapisać dostępności instruktora.',
    logLabel: 'updateMyAvailabilityAction',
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
