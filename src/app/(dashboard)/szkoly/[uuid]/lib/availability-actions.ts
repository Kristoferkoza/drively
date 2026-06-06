'use server';

import { schoolsApiPaths } from '@/server/api-paths/schools';

import { createAvailabilityAction } from './availability-action-factory';
import {
    getDateExceptionsAvailabilityInput,
    getWeeklyAvailabilityInput,
} from './availability-payload';

export const updateMyAvailabilityAction = createAvailabilityAction({
    parse: getWeeklyAvailabilityInput,
    getEndpoint: (schoolUuid) =>
        schoolsApiPaths.membershipOwnAvailability.format({ schoolUuid }),
    successMessage: 'Dostępność instruktora została zapisana.',
    fallbackErrorMessage: 'Nie udało się zapisać dostępności instruktora.',
    logLabel: 'updateMyAvailabilityAction',
});

export const updateMyAvailabilityDateExceptionsAction = createAvailabilityAction(
    {
        parse: getDateExceptionsAvailabilityInput,
        getEndpoint: (schoolUuid) =>
            schoolsApiPaths.membershipOwnAvailability.format({ schoolUuid }),
        successMessage: 'Wyjątki dostępności instruktora zostały zapisane.',
        fallbackErrorMessage:
            'Nie udało się zapisać wyjątków dostępności instruktora.',
        logLabel: 'updateMyAvailabilityDateExceptionsAction',
    },
);

export const updateSchoolAvailabilityAction = createAvailabilityAction({
    parse: getWeeklyAvailabilityInput,
    getEndpoint: (schoolUuid) =>
        schoolsApiPaths.membershipAvailability.format({ schoolUuid }),
    successMessage: 'Dostępność szkoły została zapisana.',
    fallbackErrorMessage: 'Nie udało się zapisać dostępności szkoły.',
    logLabel: 'updateSchoolAvailabilityAction',
});

export const updateSchoolAvailabilityDateExceptionsAction = createAvailabilityAction(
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
