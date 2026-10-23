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
import { safeGet } from '@/utils/safe-get';

import type { DeniedRequirement } from '../shared/lib/area-denial';
import { getWorkSchoolDetails } from './api/school';
import type { SchoolDetails } from './schemas';

// The flags panel pages read; any other answer is asked of `capabilities`.
type SchoolAccessFlag =
    | 'canTeachLessons'
    | 'canViewLessons'
    | 'canManageLessons'
    | 'canManageAvailability'
    | 'canViewStudents'
    | 'canManageStudents'
    | 'canManageDocuments'
    | 'canManageExams'
    | 'canViewStaff'
    | 'canManageStaff'
    | 'canManageStaffPermissions'
    | 'canViewVehicles'
    | 'canManageVehicles'
    | 'canManageAnnouncements'
    | 'canManagePricing'
    | 'canViewFinances'
    | 'canManageFinances'
    | 'canEditSchoolSettings';

export interface SchoolAccess extends Pick<WorkPermissions, SchoolAccessFlag> {
    // A capability with no permission key of its own: the audit log travels
    // with editing the documentation.
    canViewLessonDocumentationAuditLog: boolean;
    schoolDetails: SchoolDetails;
    permissions: SchoolDetails['permissions'];
    capabilities: SchoolDetails['capabilities'];
    dataScope: SchoolDetails['dataScope'];
}

interface SchoolAccessOptions {
    requireAny?: readonly SchoolAccessFlag[];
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
        schoolDetails,
        permissions,
        capabilities,
        dataScope: schoolDetails.dataScope,
        canTeachLessons: hasPermission(permissions, 'canTeachLessons'),
        canViewLessons: can('lessons:view'),
        canManageLessons: can('lessons:manage'),
        canViewLessonDocumentationAuditLog: can(
            'action:view_lesson_documentation_audit',
        ),
        canManageAvailability: hasPermission(
            permissions,
            'canManageAvailability',
        ),
        canViewStudents: can('students:view'),
        canManageStudents: can('students:manage'),
        canManageDocuments: can('documents:manage'),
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
        canManagePricing: can('pricing:manage'),
        canViewFinances: can('finances:view'),
        canManageFinances: hasPermission(permissions, 'canManageFinances'),
        canEditSchoolSettings: hasPermission(
            permissions,
            'canEditSchoolSettings',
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
        !options.requireAny.some(
            (requirement) => safeGet(access, requirement) === true,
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
