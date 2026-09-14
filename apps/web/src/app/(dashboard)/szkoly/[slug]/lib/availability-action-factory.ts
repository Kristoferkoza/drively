import { createMutationAction, responseSucceeded } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { api } from '@/server';
import type { FormState } from '@/types/form-state';

import type { AvailabilityMutationInput } from './availability-payload';
import { getAvailabilityPaths } from './availability-revalidation';

interface AvailabilityActionConfig {
    parse: (
        formData: FormData,
    ) =>
        | { success: true; data: AvailabilityMutationInput }
        | { success: false; message?: string };
    getEndpoint: (schoolSlug: string) => string;
    successMessage: string;
    fallbackErrorMessage: string;
    logLabel: string;
}

export const createAvailabilityAction = ({
    parse,
    getEndpoint,
    successMessage,
    fallbackErrorMessage,
    logLabel,
}: AvailabilityActionConfig) =>
    createMutationAction<AvailabilityMutationInput, Response, FormState>({
        parse,
        mutate: ({ schoolSlug, payload }) =>
            api.patch(getEndpoint(schoolSlug), payload),
        isSuccess: responseSucceeded,
        failure: async ({ result }) => ({
            success: false,
            message: await parseApiErrorMessage(result, fallbackErrorMessage),
        }),
        revalidate: ({ input }) => getAvailabilityPaths(input.schoolSlug),
        success: () => ({
            success: true,
            message: successMessage,
        }),
        errorMessage: fallbackErrorMessage,
        logLabel,
    });
