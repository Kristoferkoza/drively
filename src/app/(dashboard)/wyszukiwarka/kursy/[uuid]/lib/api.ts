import 'server-only';

import { query } from '@/server';

import { rawSchoolCourseSchema, type SchoolCourse } from './schemas';

export const getCourseOffer = async (
    uuid: string,
): Promise<SchoolCourse | null> => {
    return query(
        `/api/v1/schools/course-offers/${uuid}/`,
        rawSchoolCourseSchema,
    );
};
