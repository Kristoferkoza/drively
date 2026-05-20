import 'server-only';

import { api } from '@/server';

import { schoolMembershipsSchema, type SchoolMemberships } from './schemas';

export const getSchoolMemberships = async (): Promise<SchoolMemberships> => {
    const response = await api.get('/api/v1/schools/memberships/');
    if (!response.ok) return [];

    const raw = await response.json();
    return schoolMembershipsSchema.parse(raw);
};
