'use server';

import { revalidatePath } from 'next/cache';

import { dashboardRoutes, driverZoneRoutes } from '@/lib/routes';
import { api } from '@/server';
import { candidateProfileApiPaths } from '@/server/api-paths/candidate-profiles';

import {
    candidateProfileFormSchema,
    rawCandidateProfileSchema,
    type CandidateProfile,
    type CandidateProfileFormInput,
} from './schemas';

// The backend upserts, so one call covers a new number and a mistyped old one,
// which is the only correction path a person has, since nothing deletes a profile.
// Outside the mutation helper: the caller renders the saved profile, which a
// `FormState` does not carry, and a failure here is a thrown message.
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
    revalidatePath(dashboardRoutes.profileData.format());
    revalidatePath(driverZoneRoutes.hub.format());

    return saved;
}
