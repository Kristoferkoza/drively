import 'server-only';

import { notFound } from 'next/navigation';

import {
    hasPermission,
    hasPermissionGroup,
    type PermissionKey,
    type WorkPermissions,
} from '@/lib/work-permissions';

import { getWorkSchoolDetails } from './api';
import type { SchoolDetails } from './schemas';

export type SchoolAccessFlags = WorkPermissions;

export interface SchoolAccess extends WorkPermissions {
    school: SchoolDetails;
    schoolDetails: SchoolDetails;
    permissions: SchoolDetails['permissions'];
}

export type SchoolAccessRequirement = keyof SchoolAccessFlags;

interface SchoolAccessOptions {
    requireAny?: SchoolAccessRequirement[];
}

export const buildSchoolAccess = (schoolDetails: SchoolDetails): SchoolAccess => {
    const permissions = schoolDetails.permissions;

    return {
        school: schoolDetails,
        schoolDetails,
        permissions,
        canTeachLessons: hasPermission(permissions, 'canTeachLessons'),
        canViewLessons: hasPermissionGroup(permissions, 'lessonView'),
        canManageLessons: hasPermission(permissions, 'canManageLessons'),
        canManageAvailability: hasPermission(permissions, 'canManageAvailability'),
        canViewStudents: hasPermissionGroup(permissions, 'studentView'),
        canManageStudents: hasPermission(permissions, 'canManageStudents'),
        canViewDocuments: hasPermissionGroup(permissions, 'documentView'),
        canManageDocuments: hasPermissionGroup(permissions, 'documentManage'),
        canViewExams: hasPermissionGroup(permissions, 'examView'),
        canManageExams: hasPermissionGroup(permissions, 'examManage'),
        canViewStaff: hasPermissionGroup(permissions, 'staffView'),
        canManageStaff: hasPermissionGroup(permissions, 'staffManage'),
        canManageStaffPermissions: hasPermission(
            permissions,
            'canManageStaffPermissions',
        ),
        canViewVehicles: hasPermissionGroup(permissions, 'vehicleView'),
        canManageVehicles: hasPermission(permissions, 'canManageVehicles'),
        canManageAnnouncements: hasPermission(
            permissions,
            'canManageAnnouncements',
        ),
        canViewPricing: hasPermissionGroup(permissions, 'pricingView'),
        canManagePricing: hasPermissionGroup(permissions, 'pricingManage'),
        canManageCourseCatalog: hasPermission(
            permissions,
            'canManageCourseCatalog',
        ),
        canViewReviews: hasPermissionGroup(permissions, 'reviewView'),
        canManageReviews: hasPermission(permissions, 'canManageReviews'),
        canViewReports: hasPermissionGroup(permissions, 'reportView'),
        canExportReports: hasPermission(permissions, 'canExportReports'),
        canViewFinances: hasPermissionGroup(permissions, 'financeView'),
        canManageFinances: hasPermission(permissions, 'canManageFinances'),
        canViewSchoolSettings: hasPermissionGroup(
            permissions,
            'schoolSettingsView',
        ),
        canEditSchoolSettings: hasPermission(permissions, 'canEditSchoolSettings'),
    };
};

const hasSchoolAccessRequirement = (
    access: SchoolAccess,
    requirement: SchoolAccessRequirement,
): boolean => hasPermission(access, requirement as PermissionKey);

export const getSchoolAccessOrNotFound = async (
    uuid: string,
    options: SchoolAccessOptions = {},
): Promise<SchoolAccess> => {
    const schoolDetails = await getWorkSchoolDetails(uuid);
    if (!schoolDetails) notFound();

    const access = buildSchoolAccess(schoolDetails);
    const requirements = options.requireAny ?? [];
    if (
        requirements.length > 0 &&
        !requirements.some((requirement) =>
            hasSchoolAccessRequirement(access, requirement),
        )
    ) {
        notFound();
    }

    return access;
};
