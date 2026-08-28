import 'server-only';

import { query, queryRequired } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    permissionCatalogSchema,
    staffMemberDetailsSchema,
    staffMembershipAuditHistorySchema,
    staffSchema,
    staffWorkloadSchema,
    type Staff,
    type StaffMemberDetails,
    type StaffMembershipAuditHistory,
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

// null for a viewer who cannot edit permissions: the catalog shares its gate
// with the editor it feeds, so a page that only renders the card for those
// viewers treats the 403 the way it treats a missing member.
export const getSchoolPermissionCatalog = async (
    schoolSlug: string,
): Promise<PermissionCatalog | null> =>
    query(
        schoolsApiPaths.membershipPermissionCatalog.format({ schoolSlug }),
        permissionCatalogSchema,
        { nullableStatuses: [401, 403, 404] },
    );

// null when the viewer cannot manage staff permissions (QA-WEB-043): the
// endpoint shares its gate with the permission and status editors, so a page
// that shows this card only to those viewers treats the 403 the same way it
// already treats a missing member, not as an error state.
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
        { params: { limit: 20 }, nullableStatuses: [401, 403, 404] },
    );
};
