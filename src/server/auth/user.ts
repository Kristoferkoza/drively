import 'server-only';

import { z } from 'zod';

import { api } from '../api';

export const currentUserSchema = z.object({
    id: z.number(),
    email: z.string().email(),
    firstName: z.string(),
    lastName: z.string(),
    date_joined: z.string(),
});

export type CurrentUser = z.infer<typeof currentUserSchema>;

export const getCurrentUser = async (): Promise<CurrentUser | null> => {
    try {
        const response = await api.get('/api/v1/auth/me/');
        if (!response.ok) return null;

        const raw = await response.json();
        return currentUserSchema.parse(raw);
    } catch (error) {
        console.error('[getCurrentUser] API error:', error);
        return null;
    }
};
