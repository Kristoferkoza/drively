import 'server-only';

import { api, type QueryParams } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    staffMemberDetailsSchema,
    staffSchema,
    type Staff,
    type StaffMemberDetails,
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
    const response = await api.get(
        schoolsApiPaths.membershipStaff.format({ schoolUuid }),
        buildStaffListParams(params),
    );

    if (!response.ok) {
        throw new Error('SCHOOL_STAFF_FETCH_FAILED');
    }

    const raw = await response.json();
    return staffSchema.parse(raw);
};

export const getSchoolStaffMember = async (
    schoolUuid: string,
    staffUuid: string,
): Promise<StaffMemberDetails | null> => {
    const response = await api.get(
        schoolsApiPaths.membershipStaffMember.format({
            schoolUuid,
            staffUuid,
        }),
    );

    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('SCHOOL_STAFF_MEMBER_FETCH_FAILED');
    }

    const raw = await response.json();
    return staffMemberDetailsSchema.parse(raw);
};
