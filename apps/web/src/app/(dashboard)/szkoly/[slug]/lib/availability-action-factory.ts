import { createMutationAction, responseSucceeded } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { api } from '@/server';
import type { FormState } from '@/types/form-state';

import {
    getCreateDateExceptionsInput,
    getDeleteDateExceptionInput,
    type AvailabilityMutationInput,
} from './availability-payload';
import { getAvailabilityPaths } from './availability-revalidation';
import { sendUntilFailure } from './send-until-failure';

const CREATE_DATE_EXCEPTION_ERROR_MESSAGE =
    'Nie udało się dodać wyjątku dostępności.';
const DELETE_DATE_EXCEPTION_ERROR_MESSAGE =
    'Nie udało się usunąć wyjątku dostępności.';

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

const refusedWith =
    (fallbackMessage: string) =>
    async ({ result }: { result: Response }): Promise<FormState> => ({
        success: false,
        message: await parseApiErrorMessage(result, fallbackMessage),
    });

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
        failure: refusedWith(fallbackErrorMessage),
        revalidate: ({ input }) => getAvailabilityPaths(input.schoolSlug),
        success: () => ({
            success: true,
            message: successMessage,
        }),
        errorMessage: fallbackErrorMessage,
        logLabel,
    });

interface DateExceptionsActionConfig {
    getPaths: (schoolSlug: string) => string[];
    logLabel: string;
}

// Own and colleague's exceptions differ only in where they are sent and which
// pages read them afterwards.
export const createDateExceptionsAction = ({
    getEndpoint,
    getPaths,
    logLabel,
}: DateExceptionsActionConfig & {
    getEndpoint: (schoolSlug: string) => string;
}) =>
    createMutationAction({
        parse: getCreateDateExceptionsInput,
        mutate: ({ schoolSlug, exceptions }) =>
            sendUntilFailure(exceptions, (exception) =>
                api.post(getEndpoint(schoolSlug), exception),
            ),
        isSuccess: responseSucceeded,
        failure: refusedWith(CREATE_DATE_EXCEPTION_ERROR_MESSAGE),
        revalidate: ({ input }) => getPaths(input.schoolSlug),
        success: ({ input }) => ({
            success: true,
            message:
                input.exceptions.length > 1
                    ? 'Wyjątki dostępności zostały dodane.'
                    : 'Wyjątek dostępności został dodany.',
        }),
        errorMessage: CREATE_DATE_EXCEPTION_ERROR_MESSAGE,
        logLabel,
    });

export const deleteDateExceptionsAction = ({
    getEndpoint,
    getPaths,
    logLabel,
}: DateExceptionsActionConfig & {
    getEndpoint: (schoolSlug: string, exceptionUuid: string) => string;
}) =>
    createMutationAction({
        parse: getDeleteDateExceptionInput,
        mutate: ({ schoolSlug, exceptionUuids }) =>
            sendUntilFailure(exceptionUuids, (exceptionUuid) =>
                api.del(getEndpoint(schoolSlug, exceptionUuid)),
            ),
        isSuccess: responseSucceeded,
        failure: refusedWith(DELETE_DATE_EXCEPTION_ERROR_MESSAGE),
        revalidate: ({ input }) => getPaths(input.schoolSlug),
        success: ({ input }) => ({
            success: true,
            message:
                input.exceptionUuids.length > 1
                    ? 'Zakres niedostępności został usunięty.'
                    : 'Wyjątek dostępności został usunięty.',
        }),
        errorMessage: DELETE_DATE_EXCEPTION_ERROR_MESSAGE,
        logLabel,
    });
