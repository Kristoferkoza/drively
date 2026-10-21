import 'server-only';

import { api, query, queryRequired } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation, type MutationResult } from '@/server/read-mutation';

import {
    permissionCatalogSchema,
    staffMemberDetailsSchema,
    staffMembershipAuditHistorySchema,
    staffSchema,
    staffWorkloadSchema,
    type Staff,
    type StaffMemberDetails,
    type StaffMembershipAuditHistory,
    type StaffTeachingInput,
    type StaffWorkload,
} from './schemas';
import type { PermissionCatalog, StaffListParams } from './types';

export const getSchoolStaff = async (
    schoolSlug: string,
    params: StaffListParams,
): Promise<Staff> => {
    return queryRequired(
        schoolsApiPaths.membershipStaff.format({ schoolSlug }),
        staffSchema,
        { params },
    );
};

export const getStaffWorkload = async (
    schoolSlug: string,
    params: { weekStart?: string; sortBy?: string },
): Promise<StaffWorkload> => {
    return queryRequired(
        schoolsApiPaths.membershipStaffWorkload.format({ schoolSlug }),
        staffWorkloadSchema,
        { params },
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
        { nullableStatuses: [403, 404] },
    );
};

// null for a viewer who cannot edit permissions: the catalog shares its gate
// with the editor it feeds, so a page that only renders the card for those
// viewers treats the 403 the way it treats a missing member.
export const getSchoolPermissionCatalog = async (
    schoolSlug: string,
): Promise<PermissionCatalog | null> =>
    query(
        schoolsApiPaths.membershipPermissionCatalog.format({ schoolSlug }),
        permissionCatalogSchema,
        { nullableStatuses: [403, 404] },
    );

// Null when the viewer cannot manage staff permissions: the endpoint shares its
// gate with the editors, so a 403 reads like a missing member, not an error.
export const getSchoolStaffMembershipAuditHistory = async (
    schoolSlug: string,
    staffUuid: string,
): Promise<StaffMembershipAuditHistory | null> => {
    return query(
        schoolsApiPaths.membershipStaffMembershipAudit.format({
            schoolSlug,
            staffUuid,
        }),
        staffMembershipAuditHistorySchema,
        { params: { limit: 20 }, nullableStatuses: [403, 404] },
    );
};

export const updateSchoolStaffTeaching = async ({
    schoolSlug,
    staffUuid,
    categories,
    instructorRecordNumber,
    expectedUpdatedAt,
}: StaffTeachingInput): Promise<MutationResult<'saved'>> => {
    const response = await api.patch(
        schoolsApiPaths.membershipStaffSection.format({
            schoolSlug,
            staffUuid,
            section: 'teaching',
        }),
        { categories, instructorRecordNumber, expectedUpdatedAt },
    );

    return readMutation(response, {
        key: 'saved',
        fallbackMessage:
            'Nie udało się zapisać kategorii i numeru ewidencyjnego. Spróbuj ponownie za chwilę.',
        failureCode: 'SCHOOL_STAFF_TEACHING_UPDATE_FAILED',
        refusalStatuses: [400, 403, 404, 409],
    });
};
