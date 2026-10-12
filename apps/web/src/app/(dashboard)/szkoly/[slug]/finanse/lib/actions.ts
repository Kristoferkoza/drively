'use server';

import type { z } from 'zod';

import { createMutationAction, responseSucceeded } from '@/lib/actions';
import { parseApiFieldErrors } from '@/lib/api-errors';
import { getStringValue } from '@/lib/forms/form-data';
import { toValidationResult } from '@/lib/forms/to-validation-result';
import { schoolRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/form-state';

import { setSchoolInstructorHourlyRate } from './api';
import { instructorRateFormSchema } from './schemas/instructor-rate';
import { sellerCompanyDataSchema } from './schemas/seller-account';

type SellerCompanyDataField = 'taxId' | 'registryId' | 'bankAccount';

interface SellerCompanyDataFormState extends FormState {
    fieldErrors?: Partial<Record<SellerCompanyDataField, string>>;
}

export const submitSellerCompanyDataAction = createMutationAction<
    z.infer<typeof sellerCompanyDataSchema>,
    Response,
    SellerCompanyDataFormState
>({
    parse: (formData) => {
        const parsed = sellerCompanyDataSchema.safeParse({
            schoolSlug: getStringValue(formData, 'schoolSlug'),
            taxId: getStringValue(formData, 'taxId'),
            registryId: getStringValue(formData, 'registryId'),
            bankAccount: getStringValue(formData, 'bankAccount'),
        });

        if (!parsed.success) {
            return {
                success: false as const,
                message: 'Sprawdź dane firmy.',
            };
        }

        return { success: true as const, data: parsed.data };
    },
    mutate: (input) =>
        api.put(
            schoolsApiPaths.membershipSellerAccount.format({
                schoolSlug: input.schoolSlug,
            }),
            {
                taxId: input.taxId,
                registryId: input.registryId,
                bankAccount: input.bankAccount,
            },
        ),
    isSuccess: responseSucceeded,
    // The checksum message is the point of the whole check, so it lands on the
    // field it is about rather than in a generic box under the form.
    failure: async ({ result }) => {
        const raw: unknown = await result.json().catch(() => ({}));
        const fieldErrors = parseApiFieldErrors<SellerCompanyDataField>(raw);

        return {
            success: false,
            message: 'Sprawdź dane firmy.',
            ...(Object.keys(fieldErrors).length > 0 ? { fieldErrors } : {}),
        };
    },
    revalidate: ({ input }) => [
        schoolRoutes.financesTab.format({
            schoolSlug: input.schoolSlug,
            tab: 'rozliczenia',
        }),
    ],
    success: () => ({
        success: true,
        message:
            'Dane firmy zapisane. Sprawdzimy je przed uruchomieniem sprzedaży.',
    }),
    errorMessage: 'Nie udało się zapisać danych firmy.',
    logLabel: 'submitSellerCompanyDataAction',
});

// The rate is the one input: hours and amounts stay the backend's to compute.
export const setInstructorHourlyRateAction = createMutationAction({
    parse: (formData) =>
        toValidationResult(
            instructorRateFormSchema.safeParse({
                schoolSlug: getStringValue(formData, 'schoolSlug'),
                instructorUuid: getStringValue(formData, 'instructorUuid'),
                hourlyRate: getStringValue(formData, 'hourlyRate'),
            }),
            'Podaj stawkę w pełnych złotych.',
        ),
    mutate: setSchoolInstructorHourlyRate,
    isSuccess: (result) => Boolean(result.saved),
    failure: ({ result }) => ({
        success: false,
        message: result.errorMessage || 'Nie udało się zapisać stawki.',
    }),
    revalidate: ({ input }) => [
        schoolRoutes.financesTab.format({
            schoolSlug: input.schoolSlug,
            tab: 'instruktorzy',
        }),
    ],
    success: ({ input }) => ({
        success: true,
        message: input.hourlyRate
            ? 'Stawka zapisana. Kwoty do wypłaty są przeliczone.'
            : 'Stawka usunięta.',
    }),
    errorMessage: 'Nie udało się zapisać stawki.',
    logLabel: 'setInstructorHourlyRateAction',
});
