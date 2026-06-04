import 'server-only';

import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { schoolMembershipsSchema, type SchoolMemberships } from './schemas';

export const getSchoolMemberships = async (): Promise<SchoolMemberships> => {
    const response = await api.get(schoolsApiPaths.memberships.format());
    if (!response.ok) return [];

    const raw = await response.json();
    return schoolMembershipsSchema.parse(raw);
};
