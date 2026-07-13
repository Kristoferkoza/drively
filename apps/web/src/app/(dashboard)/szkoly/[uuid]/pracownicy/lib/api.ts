import 'server-only';

import { query, queryRequired, type QueryParams } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    staffMemberDetailsSchema,
    staffSchema,
    staffWorkloadSchema,
    type Staff,
    type StaffMemberDetails,
    type StaffWorkload,
} from './schemas';
import type { StaffListParams } from './types';

const buildStaffListParams = ({
    search,
    role,
    sortBy,
    status,
    access,
    limit,
    offset,
}: StaffListParams): QueryParams => ({
    search,
    role,
    sortBy,
    status,
    access,
    limit,
    offset,
});

export const getSchoolStaff = async (
    schoolUuid: string,
    params: StaffListParams,
): Promise<Staff> => {
    return queryRequired(
        schoolsApiPaths.membershipStaff.format({ schoolUuid }),
        staffSchema,
        { params: buildStaffListParams(params) },
    );
};

export const getStaffWorkload = async (
    schoolUuid: string,
    params: { weekStart?: string },
): Promise<StaffWorkload> => {
    return queryRequired(
        schoolsApiPaths.membershipStaffWorkload.format({ schoolUuid }),
        staffWorkloadSchema,
        { params: { weekStart: params.weekStart } },
    );
};

export const getSchoolStaffMember = async (
    schoolUuid: string,
    staffUuid: string,
): Promise<StaffMemberDetails | null> => {
    return query(
        schoolsApiPaths.membershipStaffMember.format({
            schoolUuid,
            staffUuid,
        }),
        staffMemberDetailsSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};
