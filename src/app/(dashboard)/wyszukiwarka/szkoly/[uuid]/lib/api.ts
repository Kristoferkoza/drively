import 'server-only';

import { query } from '@/server';

import {
    rawDrivingSchoolDetailsSchema,
    type DrivingSchoolDetails,
} from './schemas';

export const getSchoolDetails = async (
    uuid: string,
): Promise<DrivingSchoolDetails | null> => {
    return query(
        `/api/v1/schools/public/${uuid}/`,
        rawDrivingSchoolDetailsSchema,
    );
};
