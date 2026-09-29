'use server';

import {
    createReportMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import { getStringValue } from '@/lib/forms/form-data';
import { toValidationResult } from '@/lib/forms/to-validation-result';
import { getCurrentUserOptional } from '@/server/auth/user';
import type { FormState } from '@/types/form-state';

import { postSupportReport } from './api';
import {
    getSupportReportSchema,
    type SupportReportFormInput,
    type SupportSurface,
} from './schemas';

const REPORT_ERROR_MESSAGE =
    'Nie udało się wysłać zgłoszenia. Spróbuj ponownie.';
const REPORT_INVALID_MESSAGE = 'Uzupełnij formularz zgłoszenia.';
const REPORT_SUCCESS_MESSAGE =
    'Zgłoszenie zostało wysłane. Odezwiemy się najszybciej, jak to możliwe.';

const getSupportReportInput = (
    signedIn: boolean,
    formData: FormData,
): ValidationResult<SupportReportFormInput> => {
    const parsed = getSupportReportSchema(signedIn).safeParse({
        subject: getStringValue(formData, 'subject'),
        message: getStringValue(formData, 'message'),
        contactEmail: getStringValue(formData, 'contactEmail'),
    });

    return toValidationResult(parsed, REPORT_INVALID_MESSAGE);
};

/** The account address a signed-in reader is answered at, or null for a guest. */
export const getSupportReportContactAction = async (): Promise<string | null> =>
    (await getCurrentUserOptional())?.email ?? null;

export const submitSupportReportAction = async (
    surface: SupportSurface,
    route: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const signedIn = (await getCurrentUserOptional()) !== null;
    const mutation = createReportMutationAction({
        parse: (data) => getSupportReportInput(signedIn, data),
        mutate: (input) => postSupportReport({ ...input, surface, route }),
        successMessage: REPORT_SUCCESS_MESSAGE,
        invalidMessage: REPORT_INVALID_MESSAGE,
        errorMessage: REPORT_ERROR_MESSAGE,
        logLabel: 'submitSupportReportAction',
    });

    return mutation(_prev, formData);
};
