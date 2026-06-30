import 'server-only';

import { notFound, redirect } from 'next/navigation';

import {
    canAccessSchoolSection,
    hasAllPermissions,
    hasPermission,
    hasPermissionGroup,
    type PermissionGroupKey,
    type PermissionKey,
    type SchoolSectionKey,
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
    requireAny?: readonly SchoolAccessRequirement[];
    requireAll?: readonly SchoolAccessRequirement[];
    requireGroupsAny?: readonly PermissionGroupKey[];
    requireGroupsAll?: readonly PermissionGroupKey[];
    requireSection?: SchoolSectionKey;
}

interface SchoolAccessRedirectOptions extends SchoolAccessOptions {
    redirectTo: string;
}

export const buildSchoolAccess = (
    schoolDetails: SchoolDetails,
): SchoolAccess => {
    const permissions = schoolDetails.permissions;

    return {
        school: schoolDetails,
        schoolDetails,
        permissions,
        canTeachLessons: hasPermission(permissions, 'canTeachLessons'),
        canViewLessons: hasPermissionGroup(permissions, 'lessonView'),
        canManageLessons: hasPermissionGroup(permissions, 'lessonManage'),
        canViewLessonDocumentation: hasPermissionGroup(
            permissions,
            'lessonDocumentationView',
        ),
        canEditLessonDocumentation: hasPermissionGroup(
            permissions,
            'lessonDocumentationEdit',
        ),
        canSignLessonDocumentation:
            hasPermission(permissions, 'canSignLessonDocumentation') ||
            hasPermission(permissions, 'canTeachLessons') ||
            hasPermission(permissions, 'canManageLessons'),
        canViewTeachingNotes: hasPermissionGroup(
            permissions,
            'lessonTeachingNoteView',
        ),
        canEditTeachingNotes: hasPermissionGroup(
            permissions,
            'lessonTeachingNoteEdit',
        ),
        canExportLessonDocumentation: hasPermissionGroup(
            permissions,
            'lessonDocumentationExport',
        ),
        canViewLessonDocumentationAuditLog: hasPermissionGroup(
            permissions,
            'lessonDocumentationAuditLogView',
        ),
        canCorrectLessonDocumentation: hasPermissionGroup(
            permissions,
            'lessonDocumentationCorrect',
        ),
        canManageAvailability: hasPermission(
            permissions,
            'canManageAvailability',
        ),
        canViewStudents: hasPermissionGroup(permissions, 'studentView'),
        canManageStudents: hasPermissionGroup(permissions, 'studentManage'),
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
        canManageVehicles: hasPermissionGroup(permissions, 'vehicleManage'),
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
        canEditSchoolSettings: hasPermission(
            permissions,
            'canEditSchoolSettings',
        ),
    };
};

const hasSchoolAccessRequirement = (
    access: SchoolAccess,
    requirement: SchoolAccessRequirement,
): boolean => hasPermission(access, requirement as PermissionKey);

export const canAccessSchool = (
    access: SchoolAccess,
    options: SchoolAccessOptions = {},
): boolean => {
    const permissions = access.permissions;

    if (
        options.requireSection &&
        !canAccessSchoolSection(permissions, options.requireSection)
    ) {
        return false;
    }

    if (
        options.requireAny?.length &&
        !options.requireAny.some((requirement) =>
            hasSchoolAccessRequirement(access, requirement),
        )
    ) {
        return false;
    }

    if (
        options.requireAll?.length &&
        !hasAllPermissions(
            permissions,
            options.requireAll as readonly PermissionKey[],
        )
    ) {
        return false;
    }

    if (
        options.requireGroupsAny?.length &&
        !options.requireGroupsAny.some((group) =>
            hasPermissionGroup(permissions, group),
        )
    ) {
        return false;
    }

    if (
        options.requireGroupsAll?.length &&
        !options.requireGroupsAll.every((group) =>
            hasPermissionGroup(permissions, group),
        )
    ) {
        return false;
    }

    return true;
};

export const requireSchoolPermission = (
    access: SchoolAccess,
    options: SchoolAccessOptions = {},
): SchoolAccess => {
    if (!canAccessSchool(access, options)) notFound();
    return access;
};

export const getSchoolAccessOrNotFound = async (
    uuid: string,
    options: SchoolAccessOptions = {},
): Promise<SchoolAccess> => {
    const schoolDetails = await getWorkSchoolDetails(uuid);
    if (!schoolDetails) notFound();

    return requireSchoolPermission(buildSchoolAccess(schoolDetails), options);
};

export const getSchoolAccessOrRedirect = async (
    uuid: string,
    options: SchoolAccessRedirectOptions,
): Promise<SchoolAccess> => {
    const schoolDetails = await getWorkSchoolDetails(uuid);
    if (!schoolDetails) redirect(options.redirectTo);

    const access = buildSchoolAccess(schoolDetails);
    if (!canAccessSchool(access, options)) redirect(options.redirectTo);

    return access;
};
