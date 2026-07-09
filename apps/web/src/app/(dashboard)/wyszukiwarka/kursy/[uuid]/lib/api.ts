import 'server-only';

import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { rawSchoolCourseSchema, type SchoolCourse } from './schemas';

export const getCourseOffer = async (
    uuid: string,
): Promise<SchoolCourse | null> => {
    return query(
        schoolsApiPaths.courseOffer.format({ courseUuid: uuid }),
        rawSchoolCourseSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};
