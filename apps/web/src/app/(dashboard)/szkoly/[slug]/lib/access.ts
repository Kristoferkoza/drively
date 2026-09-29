import 'server-only';

import { notFound } from 'next/navigation';

import { getSchoolBySlug } from '@/app/(public)/szkoly-jazdy/lib/api';
import { isSchoolUuidSpelling } from '@/lib/routes/school-reference';
import {
    hasCapability,
    hasPermission,
    type CapabilityName,
    type WorkPermissions,
} from '@/lib/work-permissions';

import type { DeniedRequirement } from '../shared/lib/area-denial';
import { getWorkSchoolDetails } from './api/school';
import type { SchoolDetails } from './schemas';

type SchoolAccessFlags = WorkPermissions;

export interface SchoolAccess extends WorkPermissions {
    // Three actions the backend resolves as capabilities with no permission key
    // of their own: correction, export and the audit log travel with editing the
    // documentation. Kept as fields because the card's buttons ask for them.
    canExportLessonDocumentation: boolean;
    canViewLessonDocumentationAuditLog: boolean;
    canCorrectLessonDocumentation: boolean;
    school: SchoolDetails;
    schoolDetails: SchoolDetails;
    permissions: SchoolDetails['permissions'];
    capabilities: SchoolDetails['capabilities'];
    dataScope: SchoolDetails['dataScope'];
}

type SchoolAccessRequirement = keyof SchoolAccessFlags;

interface SchoolAccessOptions {
    requireAny?: readonly SchoolAccessRequirement[];
    requireCapabilitiesAny?: readonly CapabilityName[];
    // What to call the section when no single capability names it. Analytics
    // is opened by three unrelated ones, so reporting the first would misname
    // what the reader is being refused.
    denyAs?: DeniedRequirement;
}

// The resolved view of one membership. Every non-primitive answer comes from the
// backend's capability set; the remaining flags are raw layer-1 keys, which the
// backend emits verbatim and which stand for themselves.
const buildSchoolAccess = (schoolDetails: SchoolDetails): SchoolAccess => {
    const permissions = schoolDetails.permissions;
    const capabilities = schoolDetails.capabilities;
    const can = (capability: CapabilityName) =>
        hasCapability(capabilities, capability);

    return {
        school: schoolDetails,
        schoolDetails,
        permissions,
        capabilities,
        dataScope: schoolDetails.dataScope,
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
        canViewReviews: can('reviews:view'),
        canManageReviews: hasPermission(permissions, 'canManageReviews'),
        canViewFinances: can('finances:view'),
        canManageFinances: hasPermission(permissions, 'canManageFinances'),
        canViewSchoolSettings: can('settings:view'),
        canEditSchoolSettings: hasPermission(
            permissions,
            'canEditSchoolSettings',
        ),
        canSignCompletionCertificate: hasPermission(
            permissions,
            'canSignCompletionCertificate',
        ),
        canManageSchoolOperations: hasPermission(
            permissions,
            'canManageSchoolOperations',
        ),
    };
};

// `notFound()` runs after streaming starts, so the response is a 200 carrying a
// not-found page and monitoring by status code sees nothing, which the log line
// is for. A declaration, not an arrow: TypeScript narrows `never` only that way.
function schoolNotFound(
    slug: string,
    reason: 'uuid-spelling' | 'no-membership',
): never {
    console.warn('[school-not-found]', JSON.stringify({ slug, reason }));

    notFound();
}

const hasSchoolAccessRequirement = (
    access: SchoolAccess,
    requirement: SchoolAccessRequirement,
): boolean => hasPermission(access, requirement);

// The first entry of whichever any-of list went unmet, which in every panel
// gate is the one the section is really about. Carried here so the message and
// the gate cannot drift apart.
export interface SchoolAreaDenied {
    readonly kind: 'school-area-denied';
    readonly requirement: DeniedRequirement;
}

export const isSchoolAreaDenied = (
    result: SchoolAccess | SchoolAreaDenied,
): result is SchoolAreaDenied =>
    'kind' in result && result.kind === 'school-area-denied';

const deniedRequirement = (
    access: SchoolAccess,
    options: SchoolAccessOptions,
): DeniedRequirement | null => {
    if (
        options.requireCapabilitiesAny?.length &&
        !options.requireCapabilitiesAny.some((capability) =>
            hasCapability(access.capabilities, capability),
        )
    ) {
        return options.denyAs ?? options.requireCapabilitiesAny[0] ?? null;
    }

    if (
        options.requireAny?.length &&
        !options.requireAny.some((requirement) =>
            hasSchoolAccessRequirement(access, requirement),
        )
    ) {
        return options.denyAs ?? options.requireAny[0] ?? null;
    }

    return null;
};

// A missing permission is a refusal, not a missing page: the same school is public
// under its own address, so the public lookup tells the two cases apart. Not found
// there either, the slug never was a school and `notFound()` holds.
export const getSchoolAccessOrForbidden = async (
    slug: string,
    options: SchoolAccessOptions = {},
): Promise<SchoolAccess | SchoolAreaDenied> => {
    if (isSchoolUuidSpelling(slug)) schoolNotFound(slug, 'uuid-spelling');

    const schoolDetails = await getWorkSchoolDetails(slug);
    if (!schoolDetails) {
        const publicSchool = await getSchoolBySlug(slug);
        if (!publicSchool) schoolNotFound(slug, 'no-membership');

        return {
            kind: 'school-area-denied',
            requirement: 'school:no-membership',
        };
    }

    const access = buildSchoolAccess(schoolDetails);
    const requirement = deniedRequirement(access, options);
    if (requirement) {
        return { kind: 'school-area-denied', requirement };
    }

    return access;
};

// The panel addresses a school by slug only. The API accepts either spelling,
// because mobile sends the uuid it stores, but a uuid here renders a breadcrumb
// with no school name.
export const getSchoolAccessOrNotFound = async (
    slug: string,
): Promise<SchoolAccess> => {
    if (isSchoolUuidSpelling(slug)) schoolNotFound(slug, 'uuid-spelling');

    const schoolDetails = await getWorkSchoolDetails(slug);
    if (!schoolDetails) schoolNotFound(slug, 'no-membership');

    return buildSchoolAccess(schoolDetails);
};
