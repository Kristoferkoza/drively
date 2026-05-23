import 'server-only';

import { notFound } from 'next/navigation';

import type { SchoolDetails } from './schemas';
import { getWorkSchoolDetails } from './api';

export interface SchoolAccessFlags {
    canTeachLessons: boolean;
    canViewLessons: boolean;
    canManageLessons: boolean;
    canManageAvailability: boolean;
    canViewStudents: boolean;
    canManageStudents: boolean;
    canViewStaff: boolean;
    canManageStaff: boolean;
    canManageStaffPermissions: boolean;
    canViewVehicles: boolean;
    canManageVehicles: boolean;
    canManageAnnouncements: boolean;
    canViewPricing: boolean;
    canManagePricing: boolean;
    canManageCourseCatalog: boolean;
    canViewReviews: boolean;
    canManageReviews: boolean;
    canViewReports: boolean;
    canExportReports: boolean;
    canViewFinances: boolean;
    canManageFinances: boolean;
    canViewSchoolSettings: boolean;
    canEditSchoolSettings: boolean;
}

export interface SchoolAccess extends SchoolAccessFlags {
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
        canTeachLessons: permissions.canTeachLessons,
        canViewLessons:
            permissions.canTeachLessons ||
            permissions.canViewLessons ||
            permissions.canManageLessons,
        canManageLessons: permissions.canManageLessons,
        canManageAvailability: permissions.canManageAvailability,
        canViewStudents:
            permissions.canViewStudents || permissions.canManageStudents,
        canManageStudents: permissions.canManageStudents,
        canViewStaff:
            permissions.canViewStaff ||
            permissions.canManageStaff ||
            permissions.canManageStaffPermissions,
        canManageStaff:
            permissions.canManageStaff || permissions.canManageStaffPermissions,
        canManageStaffPermissions: permissions.canManageStaffPermissions,
        canViewVehicles:
            permissions.canViewVehicles || permissions.canManageVehicles,
        canManageVehicles: permissions.canManageVehicles,
        canManageAnnouncements: permissions.canManageAnnouncements,
        canViewPricing:
            permissions.canViewPricing ||
            permissions.canManagePricing ||
            permissions.canManageCourseCatalog,
        canManagePricing:
            permissions.canManagePricing || permissions.canManageCourseCatalog,
        canManageCourseCatalog: permissions.canManageCourseCatalog,
        canViewReviews:
            permissions.canViewReviews || permissions.canManageReviews,
        canManageReviews: permissions.canManageReviews,
        canViewReports:
            permissions.canViewReports || permissions.canExportReports,
        canExportReports: permissions.canExportReports,
        canViewFinances:
            permissions.canViewFinances || permissions.canManageFinances,
        canManageFinances: permissions.canManageFinances,
        canViewSchoolSettings:
            permissions.canViewSchoolSettings || permissions.canEditSchoolSettings,
        canEditSchoolSettings: permissions.canEditSchoolSettings,
    };
};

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
        !requirements.some((requirement) => access[requirement])
    ) {
        notFound();
    }

    return access;
};
