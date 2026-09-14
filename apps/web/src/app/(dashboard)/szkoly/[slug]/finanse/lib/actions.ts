'use server';

import type { z } from 'zod';

import { createMutationAction, responseSucceeded } from '@/lib/actions';
import { parseApiFieldErrors } from '@/lib/api-errors';
import { getStringValue } from '@/lib/forms/form-data';
import { schoolRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/form-state';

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
        const raw = await result.json().catch(() => ({}));
        const fieldErrors = parseApiFieldErrors<SellerCompanyDataField>({
            errors: raw,
        });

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
