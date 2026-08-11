'use server';

import { revalidatePath } from 'next/cache';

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

/**
 * Records the acceptance of the documents the person just read.
 *
 * The versions are taken from the rendered documents rather than from the form,
 * so a client cannot claim it showed a text it did not: the backend refuses the
 * whole call when a version differs from the current one.
 */
export async function acceptLegalDocumentsAction(
    documents: LegalDocumentKey[],
): Promise<LegalAcceptanceResult> {
    const described = describePendingDocuments(documents);
    if (described.length === 0) {
        return { success: false, message: 'Nie wybrano żadnego dokumentu.' };
    }

    const response = await api.post(authApiPaths.legalAccept.format(), {
        documents: described.map((document) => document.key),
        versions: Object.fromEntries(
            described.map((document) => [document.key, document.version]),
        ),
    });

    if (!response.ok) {
        return {
            success: false,
            message: await parseApiErrorMessage(
                response,
                'Nie udało się zapisać zgody. Spróbuj ponownie.',
            ),
        };
    }

    // The gate in the dashboard layout reads the profile, so it has to be read
    // again rather than from the cache of the request that redirected here.
    revalidatePath('/', 'layout');

    return { success: true };
}
