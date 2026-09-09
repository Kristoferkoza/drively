import 'server-only';

import { query } from '@/server';
import { candidateProfileApiPaths } from '@/server/api-paths/candidate-profiles';

import { rawCandidateProfilesSchema, type CandidateProfile } from './schemas';

/** An empty list is an empty state: most people have no profile until they apply. */
export const getMyCandidateProfiles = async (): Promise<CandidateProfile[]> =>
    query(candidateProfileApiPaths.list.format(), rawCandidateProfilesSchema, {
        fallback: [],
        fallbackStatuses: [401, 403, 404],
    });
