import 'server-only';

import { api } from '@/server';

import { schoolDetails, type SchoolDetails } from './schemas';

export const getWorkSchoolDetails = async (
    uuid: string,
): Promise<SchoolDetails | null> => {
    const response = await api.get(`/api/v1/schools/memberships/${uuid}/`);
    if (response.status === 404) return null;
    if (!response.ok) {
        throw new Error('WORK_SCHOOL_DETAILS_FETCH_FAILED');
    }

    const raw = await response.json();
    return schoolDetails.parse(raw);
};
