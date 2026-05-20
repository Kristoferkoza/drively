import 'server-only';

import { api } from '@/server';

import { userAccountSchema, type UserAccount } from './schemas';

/**
 * Loads account metadata for the authenticated user from drively-backend.
 */
export async function getUserAccountAction(): Promise<UserAccount | null> {
    try {
        const response = await api.get('/api/v1/auth/account/');
        if (!response.ok) return null;

        const raw = await response.json();
        return userAccountSchema.parse(raw);
    } catch (error) {
        console.error('[getUserAccountAction] API error:', error);
        return null;
    }
}
