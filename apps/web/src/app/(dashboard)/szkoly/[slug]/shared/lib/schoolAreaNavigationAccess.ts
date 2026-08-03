import { schoolRoutes } from '@/lib/routes';
import { hasCapability, hasSchoolModule } from '@/lib/work-permissions/access';
import type { SchoolPolicy } from '@/lib/work-permissions/access';

import type { SchoolFinanceTabKey } from './schoolAreaNavigationTypes';

// Navigation gating asks the backend's resolved capability set (ABAC-04); only
// single permission keys — layer-1 primitives the backend emits verbatim — are
// read straight off the permission map. Hiding a tile is still not a security
// boundary: every route and mutation is re-guarded server-side.
export const canAccessStudentOperations = ({
    permissions,
    capabilities,
}: SchoolPolicy) =>
    hasCapability(capabilities, 'students:view') &&
    permissions.canManageStudents;

export const canAccessSchoolProfileArea = () => true;

// The operations hub is a union of three unrelated jobs; the backend registry
// decides it (apps/schools/modules.py) and its presence in the payload is the
// answer — restating the union here is how the two drifted before SHELL-01.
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

export const canAccessFinanceOffer = (policy: SchoolPolicy) =>
    canAccessFinanceArea(policy) ||
    hasCapability(policy.capabilities, 'pricing:view');

export const canAccessFinanceTab = (
    policy: SchoolPolicy,
    tab: SchoolFinanceTabKey,
) => {
    switch (tab) {
        case 'overview':
        case 'payments':
        case 'settlements':
        case 'instructorPayouts':
            return canAccessFinanceArea(policy);
        case 'offer':
            return canAccessFinanceOffer(policy);
    }
};

export const getDefaultFinanceAreaHref = (
    schoolSlug: string,
    policy: SchoolPolicy,
) => {
    if (canAccessFinanceArea(policy)) {
        return schoolRoutes.finances.format({ schoolSlug });
    }

    if (canAccessFinanceOffer(policy)) {
        return schoolRoutes.financeOffer.format({ schoolSlug });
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
