'use server';

import { createMutationAction, type ValidationResult } from '@/lib/actions';
import { toValidationResult } from '@/lib/forms/to-validation-result';
import type { FormState } from '@/types/form-state';

import { postSupportReport } from './api';
import {
    createPublicSupportReportSchema,
    createSupportReportSchema,
    type SupportReportFormInput,
    type SupportSurface,
} from './schemas';

const REPORT_ERROR_MESSAGE =
    'Nie udało się wysłać zgłoszenia. Spróbuj ponownie.';
const REPORT_INVALID_MESSAGE = 'Uzupełnij formularz zgłoszenia.';
const REPORT_SUCCESS_MESSAGE =
    'Zgłoszenie zostało wysłane. Odezwiemy się najszybciej, jak to możliwe.';

const getSupportReportInput = (
    surface: SupportSurface,
    formData: FormData,
): ValidationResult<SupportReportFormInput> => {
    const schema =
        surface === 'WEB_PUBLIC'
            ? createPublicSupportReportSchema
            : createSupportReportSchema;

    const parsed = schema.safeParse({
        subject: String(formData.get('subject') ?? ''),
        message: String(formData.get('message') ?? ''),
        contactEmail: String(formData.get('contactEmail') ?? ''),
    });

    return toValidationResult(parsed, REPORT_INVALID_MESSAGE);
};

// A report never changes what the reporter themselves sees, so this never
// revalidates a path, matching the moderation report actions it mirrors.
export const submitSupportReportAction = async (
    surface: SupportSurface,
    route: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: (data) => getSupportReportInput(surface, data),
        mutate: (input) => postSupportReport({ ...input, surface, route }),
        isSuccess: (result) => Boolean(result.report),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? REPORT_ERROR_MESSAGE,
        }),
        success: () => ({ success: true, message: REPORT_SUCCESS_MESSAGE }),
        invalidMessage: REPORT_INVALID_MESSAGE,
        errorMessage: REPORT_ERROR_MESSAGE,
        logLabel: 'submitSupportReportAction',
    });

    return mutation(_prev, formData);
};
