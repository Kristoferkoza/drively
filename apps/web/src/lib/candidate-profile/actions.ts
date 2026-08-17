'use server';

import { revalidatePath } from 'next/cache';

import { api } from '@/server';
import { candidateProfileApiPaths } from '@/server/api-paths/candidate-profiles';

import {
    candidateProfileFormSchema,
    rawCandidateProfileSchema,
    type CandidateProfile,
    type CandidateProfileFormInput,
} from './schemas';

/**
 * Records the number the office issued for one category.
 *
 * The backend upserts: it finds the live profile for that category or opens one,
 * then assigns the number. So the same call covers "I have a new number" and "I
 * mistyped the old one", which is the only correction path a person has, since
 * nothing deletes a profile.
 */
export async function saveCandidateProfileNumberAction(
    input: CandidateProfileFormInput,
): Promise<CandidateProfile> {
    const parsed = candidateProfileFormSchema.parse(input);

    const response = await api.put(
        candidateProfileApiPaths.detail.format({
            category: parsed.category.toUpperCase(),
        }),
        { pkkNumber: parsed.pkkNumber },
    );

    if (!response.ok) {
        throw new Error('Failed to save candidate profile number');
    }

    const saved = rawCandidateProfileSchema.parse(await response.json());

    // Both surfaces read the same list, so both go stale on one write.
    revalidatePath('/profil/dane');
    revalidatePath('/strefa-kierowcy');

    return saved;
}
