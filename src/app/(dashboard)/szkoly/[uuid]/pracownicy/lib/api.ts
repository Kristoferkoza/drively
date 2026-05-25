import 'server-only';

import { api, type QueryParams } from '@/server';

import { staffMemberDetailsSchema, staffSchema, type Staff, type StaffMemberDetails } from './schemas';

interface StaffListParams {
    search?: string;
    role?: string;
    sortBy?: string;
    status?: string;
    access?: string;
    limit: number;
    offset: number;
}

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
        `/api/v1/schools/memberships/${schoolUuid}/staff/`,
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
        `/api/v1/schools/memberships/${schoolUuid}/staff/${staffUuid}/`,
    );

    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('SCHOOL_STAFF_MEMBER_FETCH_FAILED');
    }

    const raw = await response.json();
    return staffMemberDetailsSchema.parse(raw);
};
