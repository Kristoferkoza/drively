'use server';

import { runMutationAction } from '@/lib/actions';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import { updateSchoolServiceOrderFulfillmentService } from './api';
import {
    schoolServiceOrderFulfillmentFormSchema,
    type SchoolServiceOrderFulfillmentFormData,
} from './schemas';
import type { SchoolServiceOrderMutationResult } from './types';

const UNEXPECTED_ERROR_MESSAGE = 'Nie udało się zaktualizować realizacji.';

const orderFulfillmentMutationSucceeded = (
    result: SchoolServiceOrderMutationResult,
) => result.success;

export const updateSchoolServiceOrderFulfillment = async (
    input: SchoolServiceOrderFulfillmentFormData,
): Promise<FormState> => {
    const validatedInput =
        schoolServiceOrderFulfillmentFormSchema.safeParse(input);

    if (!validatedInput.success) {
        return {
            success: false,
            message: 'Nieprawidłowe dane realizacji zamówienia.',
        };
    }

    return runMutationAction({
        mutate: () =>
            updateSchoolServiceOrderFulfillmentService(validatedInput.data),
        isSuccess: orderFulfillmentMutationSucceeded,
        revalidate: () => [
            schoolRoutes.serviceOrders.format({
                schoolUuid: validatedInput.data.schoolUuid,
            }),
            schoolRoutes.finances.format({
                schoolUuid: validatedInput.data.schoolUuid,
            }),
        ],
        success: () => ({
            success: true,
            message: 'Status realizacji został zaktualizowany.',
        }),
        errorMessage: UNEXPECTED_ERROR_MESSAGE,
        logLabel: 'updateSchoolServiceOrderFulfillment',
    });
};
