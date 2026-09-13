'use server';

import { revalidatePath } from 'next/cache';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { api } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import {
    describePendingDocuments,
    type LegalDocumentKey,
} from './lib/documents';

export interface LegalAcceptanceResult {
    success: boolean;
    message?: string;
}

/** Versions come from the rendered documents, so a client cannot claim a text it did not show. */
export async function acceptLegalDocumentsAction(
    documents: LegalDocumentKey[],
): Promise<LegalAcceptanceResult> {
    const described = describePendingDocuments(documents);
    if (described.length === 0) {
        return { success: false, message: 'Nie wybrano żadnego dokumentu.' };
    }

    return runMutationAction({
        logLabel: 'acceptLegalDocumentsAction',
        mutate: () =>
            api.post(authApiPaths.legalAccept.format(), {
                documents: described.map((document) => document.key),
                versions: Object.fromEntries(
                    described.map((document) => [
                        document.key,
                        document.version,
                    ]),
                ),
            }),
        isSuccess: responseSucceeded,
        failure: async (response) => ({
            success: false,
            message: await parseApiErrorMessage(
                response,
                'Nie udało się zapisać zgody. Spróbuj ponownie.',
            ),
        }),
        success: () => {
            // The gate in the dashboard layout reads the profile, so it has to
            // be read again rather than from the cache of the request that
            // redirected here. Layout scope, which `revalidate` cannot name.
            revalidatePath('/', 'layout');

            return { success: true };
        },
    });
}
