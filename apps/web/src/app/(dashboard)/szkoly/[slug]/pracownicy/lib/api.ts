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
    branch,
    limit,
    offset,
}: StaffListParams): QueryParams => ({
    search,
    role,
    sortBy,
    status,
    access,
    branch,
    limit,
    offset,
});

export const getSchoolStaff = async (
    schoolSlug: string,
    params: StaffListParams,
): Promise<Staff> => {
    return queryRequired(
        schoolsApiPaths.membershipStaff.format({ schoolSlug }),
        staffSchema,
        { params: buildStaffListParams(params) },
    );
};

export const getStaffWorkload = async (
    schoolSlug: string,
    params: { weekStart?: string },
): Promise<StaffWorkload> => {
    return queryRequired(
        schoolsApiPaths.membershipStaffWorkload.format({ schoolSlug }),
        staffWorkloadSchema,
        { params: { weekStart: params.weekStart } },
    );
};

export const getSchoolStaffMember = async (
    schoolSlug: string,
    staffUuid: string,
): Promise<StaffMemberDetails | null> => {
    return query(
        schoolsApiPaths.membershipStaffMember.format({
            schoolSlug,
            staffUuid,
        }),
        staffMemberDetailsSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};
