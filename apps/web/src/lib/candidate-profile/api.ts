import 'server-only';

import { query } from '@/server';
import { candidateProfileApiPaths } from '@/server/api-paths/candidate-profiles';

import { rawCandidateProfilesSchema, type CandidateProfile } from './schemas';

/**
 * The authenticated person's own candidate profiles.
 *
 * An empty list is an empty state, not an error: most people have no profile
 * until they apply at the starostwo.
 */
export const getMyCandidateProfiles = async (): Promise<CandidateProfile[]> =>
    query(candidateProfileApiPaths.list.format(), rawCandidateProfilesSchema, {
        fallback: [],
        fallbackStatuses: [401, 403, 404],
    });
