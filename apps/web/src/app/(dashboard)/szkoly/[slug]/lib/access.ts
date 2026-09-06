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

import type { DeniedRequirement } from '../shared/lib/areaDenial';
import { getWorkSchoolDetails } from './api';
import type { SchoolDetails } from './schemas';

type SchoolAccessFlags = WorkPermissions;

export interface SchoolAccess extends WorkPermissions {
    // Three actions the backend still resolves as capabilities but that no
    // longer have a permission key of their own: correction, export and the
    // documentation audit log travel with editing the documentation now.
    // Kept as fields because buttons on the documentation card ask for them.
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
    /**
     * What to call the section when no single capability names it.
     *
     * Analytics is the case this exists for: three unrelated capabilities open
     * it, so reporting the first would tell someone standing on `/analityka`
     * that "Opinie i zdawalność" are outside their scope.
     */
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

/**
 * Says "no such school" and leaves a trace that it happened.
 *
 * `notFound()` here runs after streaming has started, so Next cannot change the
 * status and the response is a 200 carrying a "not found" page. Owner's
 * decision, 2026-08-09: the status stays. Nobody reading the page can tell, and
 * moving the check ahead of the render would touch the gate every school page
 * goes through. What was actually missing is the signal: monitoring counts by
 * response code, so today nothing records that somebody reached for a school
 * that is not there. This line is that record.
 */
// A function declaration, not the arrow the rest of this file uses: TypeScript
// narrows on a `never` return only when the declaration says so explicitly, and
// the callers below rely on that to know the school is non-null afterwards.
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

/**
 * The requirement a membership failed, so the screen can name it.
 *
 * Reported as the first entry of whichever list went unmet: these lists are
 * any-of, and in every gate in the panel the first entry is the one the section
 * is really about. Carrying it here rather than letting the page repeat the
 * capability is what stops the message and the gate from drifting apart - the
 * five hand-written denials that existed before had already described the same
 * missing permission three different ways.
 */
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
        return options.denyAs ?? options.requireCapabilitiesAny[0];
    }

    if (
        options.requireAny?.length &&
        !options.requireAny.some((requirement) =>
            hasSchoolAccessRequirement(access, requirement),
        )
    ) {
        return options.denyAs ?? options.requireAny[0];
    }

    return null;
};

/**
 * The school this route is about, or the reason this role may not open it.
 *
 * Replaces `getSchoolAccessOrNotFound` wherever a permission is required. The
 * `notFound()` in that function is what the review of 2026-08-07 measured as 42
 * false "Nie znaleziono strony" answers against 6 proper denials: a section that
 * exists and is visible to the owner was telling everybody else the address was
 * wrong. `notFound()` stays only for the uuid spelling of an address and for a
 * slug that names no school at all.
 *
 * A slug with no membership is not automatically one of those: the same school
 * is already public under `/szkoly-jazdy/<miasto>/<slug>` (QA-DESIGN-015), so
 * "the account is not a member here" is a real answer, not a cover story for a
 * missing page. `getSchoolBySlug` (the public, unauthenticated lookup the
 * marketing pages already use) tells the two cases apart without a new
 * endpoint: found there, the account is denied by name; not found there
 * either, the slug never was a school and `notFound()` is the truth.
 *
 * The page renders `SchoolAreaForbidden`, which keeps the module tabs, so the
 * person can still reach the parts of the module they do have.
 */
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

/**
 * The panel addresses a school by slug, and only by slug.
 *
 * The API deliberately accepts either spelling (`build_school_lookup`,
 * L26-STD-03: mobile sends the uuid it already stores), so a uuid in a web
 * address used to load the page - just badly. It rendered with "Wybierz szkołę"
 * where the school name belongs, because the breadcrumb has a slug to work with
 * and nothing else. Two spellings of one address also mean two entries in
 * history, two things to compare in a bug report, and one of them wrong.
 *
 * Owner's decision, 2026-08-08: the uuid spelling is not an address here.
 * Checked before the fetch so it costs nothing, and safe to make strict now
 * because nothing in the product still emits such a link - `panel_urls.py` on
 * the backend builds every one of them from the slug, and mobile never opens the
 * web panel (its `Linking.openURL` calls are mailto, tel, checkout and external
 * driver-zone links only).
 */
export const getSchoolAccessOrNotFound = async (
    slug: string,
): Promise<SchoolAccess> => {
    if (isSchoolUuidSpelling(slug)) schoolNotFound(slug, 'uuid-spelling');

    const schoolDetails = await getWorkSchoolDetails(slug);
    if (!schoolDetails) schoolNotFound(slug, 'no-membership');

    return buildSchoolAccess(schoolDetails);
};
