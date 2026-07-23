import 'server-only';

import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { rawSchoolSettingsSchema, type SchoolSettings } from './schemas';

export const getSchoolSettings = async (
    uuid: string,
): Promise<SchoolSettings | null> => {
    return query(
        schoolsApiPaths.membershipSettings.format({ schoolSlug: uuid }),
        rawSchoolSettingsSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};
