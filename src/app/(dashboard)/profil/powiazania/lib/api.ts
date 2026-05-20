import 'server-only';

import { api } from '@/server';

import { rawUserConnectionsSchema, type UserConnections } from './schemas';

export const getUserConnections = async (): Promise<UserConnections> => {
    const response = await api.get('/api/v1/schools/connections/');
    if (!response.ok) {
        throw new Error('USER_CONNECTIONS_FETCH_FAILED');
    }

    const raw = await response.json();
    return rawUserConnectionsSchema.parse(raw);
};
