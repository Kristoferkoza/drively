import 'server-only';

import { query } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { profileSecuritySchema, type ProfileSecurityData } from './schemas';

const EMPTY_PROFILE_SECURITY: ProfileSecurityData = { loginHistory: [] };

export const getProfileSecurity = async (): Promise<ProfileSecurityData> => {
    return query(authApiPaths.profileSecurity.format(), profileSecuritySchema, {
        fallback: EMPTY_PROFILE_SECURITY,
        fallbackStatuses: [401, 403, 404],
    });
};
