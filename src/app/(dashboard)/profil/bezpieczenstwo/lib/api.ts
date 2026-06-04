import 'server-only';

import { api } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { profileSecuritySchema, type ProfileSecurityData } from './schemas';

export const getProfileSecurity = async (): Promise<ProfileSecurityData> => {
    const response = await api.get(authApiPaths.profileSecurity.format());
    if (!response.ok) return { loginHistory: [] };

    const raw = await response.json();
    return profileSecuritySchema.parse(raw);
};
