import 'server-only';

import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { rawSchoolSettingsSchema, type SchoolSettings } from './schemas';

export const getSchoolSettings = async (
    uuid: string,
): Promise<SchoolSettings | null> => {
    const response = await api.get(
        schoolsApiPaths.membershipSettings.format({ schoolUuid: uuid }),
    );

    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('SCHOOL_SETTINGS_FETCH_FAILED');
    }

    const raw = await response.json();
    return rawSchoolSettingsSchema.parse(raw);
};
