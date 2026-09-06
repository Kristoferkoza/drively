import { schoolRoutes } from '@/lib/routes';
import { hasCapability, hasSchoolModule } from '@/lib/work-permissions/access';
import type { SchoolPolicy } from '@/lib/work-permissions/access';

// Navigation gating asks the backend's resolved capability set (ABAC-04); only
// single permission keys, layer-1 primitives the backend emits verbatim, are
// read straight off the permission map. Hiding a tile is still not a security
// boundary: every route and mutation is re-guarded server-side.
export const canAccessStudentOperations = ({
    permissions,
    capabilities,
}: SchoolPolicy) =>
    hasCapability(capabilities, 'students:view') &&
    permissions.canManageStudents;

// The training register and the reports for the authority are one per centre
// by law (QA-29): a member scoped narrower than the school is refused by the
// backend with the reason named, so the tabs hide for them the way every other
// tab hides when the backend would refuse.
export const canAccessSchoolWideDocuments = (policy: SchoolPolicy) =>
    canAccessStudentOperations(policy) && policy.dataScope === 'school';

export const canAccessSchoolProfileArea = () => true;

// The operations hub is a union of three unrelated jobs; the backend registry
// decides it (apps/schools/modules.py) and its presence in the payload is the
// answer, restating the union here is how the two drifted before SHELL-01.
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
    if (canAccessSchoolSettings(policy)) {
        return schoolRoutes.schoolData.format({ schoolSlug });
    }

    if (canAccessSchoolWorkingHours(policy)) {
        return schoolRoutes.schoolWorkingHours.format({ schoolSlug });
    }

    if (canAccessSchoolCalendar(policy)) {
        return schoolRoutes.schoolCalendar.format({ schoolSlug });
    }

    if (canAccessMyAvailability(policy)) {
        return schoolRoutes.mySchedule.format({ schoolSlug });
    }

    return schoolRoutes.announcements.format({ schoolSlug });
};

export const canAccessPendingStaffRequests = ({ permissions }: SchoolPolicy) =>
    permissions.canManageStaff || permissions.canManageStaffPermissions;

export const canAccessWaitingInstructorQueue = (policy: SchoolPolicy) =>
    canAccessStudentList(policy) && policy.permissions.canManageStudents;

export const canAccessFirstLessonPlanning = (policy: SchoolPolicy) =>
    hasCapability(policy.capabilities, 'students:view') &&
    hasCapability(policy.capabilities, 'lessons:view') &&
    (policy.permissions.canManageLessons ||
        policy.permissions.canManageStudents);

export const canAccessLessonSettlements = ({ permissions }: SchoolPolicy) =>
    permissions.canTeachLessons || permissions.canManageLessons;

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
