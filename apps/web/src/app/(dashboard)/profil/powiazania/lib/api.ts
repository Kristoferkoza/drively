import 'server-only';

import { queryRequired } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { rawUserConnectionsSchema, type UserConnections } from './schemas';

export const getUserConnections = async (): Promise<UserConnections> => {
    return queryRequired(
        schoolsApiPaths.connections.format(),
        rawUserConnectionsSchema,
    );
};
