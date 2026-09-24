'use server';

import { createMutationAction } from '@/lib/actions';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import { updateSchoolServiceOrderFulfillmentService } from './api';
import {
    schoolServiceOrderFulfillmentFormSchema,
    type SchoolServiceOrderFulfillmentFormData,
} from './schemas';
import type { SchoolServiceOrderMutationResult } from './types';

const UNEXPECTED_ERROR_MESSAGE = 'Nie udało się zaktualizować realizacji.';

export const updateSchoolServiceOrderFulfillment = createMutationAction<
    SchoolServiceOrderFulfillmentFormData,
    SchoolServiceOrderMutationResult,
    FormState
>({
    parse: (formData) => {
        const parsed = schoolServiceOrderFulfillmentFormSchema.safeParse({
            schoolSlug: formData.get('schoolSlug'),
            orderUuid: formData.get('orderUuid'),
            fulfillmentStatus: formData.get('fulfillmentStatus'),
            fulfillmentNote: formData.get('fulfillmentNote') ?? '',
        });
        return parsed.success
            ? { success: true, data: parsed.data }
            : { success: false };
    },
    mutate: updateSchoolServiceOrderFulfillmentService,
    isSuccess: (result) => Boolean(result.saved),
    revalidate: ({ input }) => [
        schoolRoutes.serviceOrders.format({ schoolSlug: input.schoolSlug }),
        schoolRoutes.finances.format({ schoolSlug: input.schoolSlug }),
    ],
    success: () => ({
        success: true,
        message: 'Status realizacji został zaktualizowany.',
    }),
    failure: ({ result }) => ({
        success: false,
        message: result.errorMessage ?? UNEXPECTED_ERROR_MESSAGE,
    }),
    invalidMessage: 'Nieprawidłowe dane realizacji zamówienia.',
    errorMessage: UNEXPECTED_ERROR_MESSAGE,
    logLabel: 'updateSchoolServiceOrderFulfillment',
});
