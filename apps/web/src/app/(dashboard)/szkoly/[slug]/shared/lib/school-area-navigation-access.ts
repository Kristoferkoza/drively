import { schoolRoutes } from '@/lib/routes';
import { hasCapability, hasSchoolModule } from '@/lib/work-permissions/access';
import type { SchoolPolicy } from '@/lib/work-permissions/access';

// Only single permission keys, the primitives the backend emits verbatim, are
// read straight off the permission map. Hiding a tile is not a security boundary:
// every route and mutation is re-guarded server-side.
export const canAccessStudentOperations = ({ capabilities }: SchoolPolicy) =>
    hasCapability(capabilities, 'students:manage');

export const canAccessSchoolWideDocuments = ({
    canOpenSchoolWideDocuments,
}: SchoolPolicy) => canOpenSchoolWideDocuments;

export const canAccessSchoolProfileArea = () => true;

// The operations hub is a union of three unrelated jobs; the backend registry
// decides it (apps/schools/modules.py) and its presence in the payload is the
// answer, restating the union here is how the two drifted before.
export const canAccessOperationsHub = ({ modules }: SchoolPolicy) =>
    hasSchoolModule(modules, 'operations');

export const canAccessSchoolSettings = ({ permissions }: SchoolPolicy) =>
    permissions.canViewSchoolSettings || permissions.canEditSchoolSettings;

export const canAccessSchoolWorkingHours = ({ permissions }: SchoolPolicy) =>
    permissions.canManageAvailability;

export const canAccessMyAvailability = ({ permissions }: SchoolPolicy) =>
    permissions.canTeachLessons || permissions.canManageAvailability;

export const canAccessSchoolCalendar = (policy: SchoolPolicy) =>
    canAccessSchoolWorkingHours(policy);

export const canAccessStudentList = ({ capabilities }: SchoolPolicy) =>
    hasCapability(capabilities, 'students:view');

export const canAccessStudentDocuments = ({ capabilities }: SchoolPolicy) =>
    hasCapability(capabilities, 'documents:view');

export const canAccessStudentExams = ({ capabilities }: SchoolPolicy) =>
    hasCapability(capabilities, 'exams:view');

export const canAccessLessonArea = ({ capabilities }: SchoolPolicy) =>
    hasCapability(capabilities, 'lessons:view');

export const canAccessStaffArea = ({ capabilities }: SchoolPolicy) =>
    hasCapability(capabilities, 'staff:view');

export const canAccessVehicleArea = ({ capabilities }: SchoolPolicy) =>
    hasCapability(capabilities, 'vehicles:view');

export const canAccessFinanceArea = ({ capabilities }: SchoolPolicy) =>
    hasCapability(capabilities, 'finances:view');

export const canAccessQualityArea = ({ capabilities }: SchoolPolicy) =>
    hasCapability(capabilities, 'reviews:view');

export const canAccessSchoolPricing = ({ capabilities }: SchoolPolicy) =>
    hasCapability(capabilities, 'pricing:view');

export const getDefaultFinanceAreaHref = (
    schoolSlug: string,
    policy: SchoolPolicy,
) => {
    if (canAccessFinanceArea(policy)) {
        return schoolRoutes.finances.format({ schoolSlug });
    }

    // Somebody who only prices courses lands on the price list, which is the
    // first tab they can actually open.
    if (canAccessSchoolPricing(policy)) {
        return schoolRoutes.pricing.format({ schoolSlug });
    }

    return schoolRoutes.finances.format({ schoolSlug });
};

export const getDefaultSchoolProfileAreaHref = (
    schoolSlug: string,
    policy: SchoolPolicy,
) => {
    // A teacher who cannot edit the school comes here for their own schedule, even with view rights.
    if (
        policy.permissions.canTeachLessons &&
        !policy.permissions.canEditSchoolSettings
    ) {
        return schoolRoutes.mySchedule.format({ schoolSlug });
    }

    if (canAccessSchoolSettings(policy)) {
        return schoolRoutes.schoolData.format({ schoolSlug });
    }

    if (canAccessSchoolWorkingHours(policy)) {
        return schoolRoutes.schoolWorkingHours.format({ schoolSlug });
    }

    if (canAccessMyAvailability(policy)) {
        return schoolRoutes.mySchedule.format({ schoolSlug });
    }

    return schoolRoutes.announcements.format({ schoolSlug });
};

export const canAccessPendingStaffRequests = ({ permissions }: SchoolPolicy) =>
    permissions.canManageStaff || permissions.canManageStaffPermissions;

export const canAccessFirstLessonPlanning = ({ capabilities }: SchoolPolicy) =>
    hasCapability(capabilities, 'students:view') &&
    hasCapability(capabilities, 'lessons:view') &&
    (hasCapability(capabilities, 'lessons:manage') ||
        hasCapability(capabilities, 'students:manage'));

export const canAccessLessonSettlements = ({ permissions }: SchoolPolicy) =>
    permissions.canTeachLessons || permissions.canManageLessons;

// The backend gives the operations inbox only to staff viewers, and the to-do overview reads it.
export const canAccessOperationsOverview = (policy: SchoolPolicy) =>
    canAccessOperationsHub(policy) && canAccessStaffArea(policy);

// Someone who teaches without managing lessons gets only their own lessons to confirm.
export const confirmsOnlyOwnLessons = ({ permissions }: SchoolPolicy) =>
    permissions.canTeachLessons && !permissions.canManageLessons;

export const getDefaultOperationsAreaHref = (
    schoolSlug: string,
    policy: SchoolPolicy,
) => {
    if (canAccessOperationsOverview(policy)) {
        return schoolRoutes.operations.format({ schoolSlug });
    }

    if (canAccessLessonSettlements(policy)) {
        return schoolRoutes.operationsTab.format({
            schoolSlug,
            tab: 'rozliczenia',
        });
    }

    if (canAccessStudentOperations(policy)) {
        return schoolRoutes.operationsTab.format({
            schoolSlug,
            tab: 'kolejka',
        });
    }

    return schoolRoutes.operationsTab.format({
        schoolSlug,
        tab: 'pierwsza-jazda',
    });
};

export const canAccessOutstandingDocs = ({ capabilities }: SchoolPolicy) =>
    hasCapability(capabilities, 'action:view_lesson_documentation');

export const getDefaultStudentAreaHref = (
    schoolSlug: string,
    policy: SchoolPolicy,
) => {
    if (canAccessStudentList(policy)) {
        return schoolRoutes.students.format({ schoolSlug });
    }

    if (canAccessStudentDocuments(policy)) {
        return schoolRoutes.documents.format({ schoolSlug });
    }

    if (canAccessStudentExams(policy)) {
        return schoolRoutes.exams.format({ schoolSlug });
    }

    return schoolRoutes.students.format({ schoolSlug });
};
