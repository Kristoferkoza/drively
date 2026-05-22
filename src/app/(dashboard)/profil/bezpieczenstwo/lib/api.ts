import 'server-only';

import { api } from '@/server';

import { profileSecuritySchema, type ProfileSecurityData } from './schemas';

export const getProfileSecurity = async (): Promise<ProfileSecurityData> => {
    const response = await api.get('/api/v1/auth/profile/security/');
    if (!response.ok) return { loginHistory: [] };

    const raw = await response.json();
    return profileSecuritySchema.parse(raw);
};
