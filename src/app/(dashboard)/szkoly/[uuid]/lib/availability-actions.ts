'use server';

import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';

import { createAvailabilityAction } from './availability-action-factory';
import {
    getDateExceptionsAvailabilityInput,
    getWeeklyAvailabilityInput,
} from './availability-payload';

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
