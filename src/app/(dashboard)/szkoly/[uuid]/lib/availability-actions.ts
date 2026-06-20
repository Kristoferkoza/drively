'use server';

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
    getDateExceptionsAvailabilityInput,
    getWeeklyAvailabilityInput,
} from './availability-payload';

type AvailabilityPreviewState =
    | { success: true; preview: AvailabilityChangePreview }
    | { success: false; message: string };

const AVAILABILITY_PREVIEW_ERROR_MESSAGE =
    'Nie udało się przygotować podglądu zmiany dostępności.';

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
