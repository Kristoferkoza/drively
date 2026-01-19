import { query } from '@/server';

import { rawProfileSchema, type Profile } from './schemas';

const MY_PROFILE_PATH = '/api/v1/me/profile';

export const getMyProfile = async (): Promise<Profile | null> =>
    query(MY_PROFILE_PATH, rawProfileSchema);
