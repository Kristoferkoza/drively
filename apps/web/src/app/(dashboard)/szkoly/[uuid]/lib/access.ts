import 'server-only';

import { notFound, redirect } from 'next/navigation';

import {
    hasCapability,
    hasPermission,
    type CapabilityName,
    type WorkPermissions,
} from '@/lib/work-permissions';

import { getWorkSchoolDetails } from './api';
import type { SchoolDetails } from './schemas';

export type SchoolAccessFlags = WorkPermissions;

export interface SchoolAccess extends WorkPermissions {
    school: SchoolDetails;
    schoolDetails: SchoolDetails;
    permissions: SchoolDetails['permissions'];
    capabilities: SchoolDetails['capabilities'];
}

export type SchoolAccessRequirement = keyof SchoolAccessFlags;

interface SchoolAccessOptions {
    requireAny?: readonly SchoolAccessRequirement[];
    requireCapabilitiesAny?: readonly CapabilityName[];
}

interface SchoolAccessRedirectOptions extends SchoolAccessOptions {
    redirectTo: string;
}

// The resolved view of one membership. Every non-primitive answer comes from the
// backend's capability set; the remaining flags are raw layer-1 keys, which the
// backend emits verbatim and which stand for themselves.
export const buildSchoolAccess = (
    schoolDetails: SchoolDetails,
): SchoolAccess => {
    const permissions = schoolDetails.permissions;
    const capabilities = schoolDetails.capabilities;
    const can = (capability: CapabilityName) =>
        hasCapability(capabilities, capability);

    return {
        school: schoolDetails,
        schoolDetails,
        permissions,
        capabilities,
        canTeachLessons: hasPermission(permissions, 'canTeachLessons'),
        canViewLessons: can('lessons:view'),
        canManageLessons: can('lessons:manage'),
        canViewLessonDocumentation: can('action:view_lesson_documentation'),
        canEditLessonDocumentation: can('action:edit_lesson_documentation'),
        canSignLessonDocumentation: can('action:sign_lesson_documentation'),
        canViewTeachingNotes: can('action:view_teaching_notes'),
        canEditTeachingNotes: can('action:edit_teaching_notes'),
        canExportLessonDocumentation: can('action:export_lesson_documentation'),
        canViewLessonDocumentationAuditLog: can(
            'action:view_lesson_documentation_audit',
        ),
        canCorrectLessonDocumentation: can(
            'action:correct_lesson_documentation',
        ),
        canManageAvailability: hasPermission(
            permissions,
            'canManageAvailability',
        ),
        canViewStudents: can('students:view'),
        canManageStudents: can('students:manage'),
        canViewDocuments: can('documents:view'),
        canManageDocuments: can('documents:manage'),
        canViewExams: can('exams:view'),
        canManageExams: can('exams:manage'),
        canViewStaff: can('staff:view'),
        canManageStaff: can('staff:manage'),
        canManageStaffPermissions: hasPermission(
            permissions,
            'canManageStaffPermissions',
        ),
        canViewVehicles: can('vehicles:view'),
        canManageVehicles: can('vehicles:manage'),
        canManageAnnouncements: hasPermission(
            permissions,
            'canManageAnnouncements',
        ),
        canViewPricing: can('pricing:view'),
        canManagePricing: can('pricing:manage'),
        canManageCourseCatalog: hasPermission(
            permissions,
            'canManageCourseCatalog',
        ),
        canViewReviews: can('reviews:view'),
        canManageReviews: hasPermission(permissions, 'canManageReviews'),
        canViewFinances: can('finances:view'),
        canManageFinances: hasPermission(permissions, 'canManageFinances'),
        canViewSchoolSettings: can('settings:view'),
        canEditSchoolSettings: hasPermission(
            permissions,
            'canEditSchoolSettings',
        ),
    };
};

const hasSchoolAccessRequirement = (
    access: SchoolAccess,
    requirement: SchoolAccessRequirement,
): boolean => hasPermission(access, requirement);

export const canAccessSchool = (
    access: SchoolAccess,
    options: SchoolAccessOptions = {},
): boolean => {
    if (
        options.requireAny?.length &&
        !options.requireAny.some((requirement) =>
            hasSchoolAccessRequirement(access, requirement),
        )
    ) {
        return false;
    }

    if (
        options.requireCapabilitiesAny?.length &&
        !options.requireCapabilitiesAny.some((capability) =>
            hasCapability(access.capabilities, capability),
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
