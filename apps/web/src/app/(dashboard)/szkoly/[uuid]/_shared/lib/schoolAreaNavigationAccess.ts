import { schoolRoutes } from '@/lib/routes';
import { hasCapability } from '@/lib/work-permissions/access';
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

export const canAccessStudentArea = (policy: SchoolPolicy) =>
    canAccessStudentList(policy) ||
    canAccessStudentDocuments(policy) ||
    canAccessStudentExams(policy);

export const canAccessMessagesArea = ({ capabilities }: SchoolPolicy) =>
    hasCapability(capabilities, 'chat:view');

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
            return canAccessFinanceArea(policy);
        case 'offer':
            return canAccessFinanceOffer(policy);
    }
};

export const getDefaultFinanceAreaHref = (
    schoolUuid: string,
    policy: SchoolPolicy,
) => {
    if (canAccessFinanceArea(policy)) {
        return schoolRoutes.finances.format({ schoolUuid });
    }

    if (canAccessFinanceOffer(policy)) {
        return schoolRoutes.financeOffer.format({ schoolUuid });
    }

    return schoolRoutes.finances.format({ schoolUuid });
};

export const getDefaultSchoolProfileAreaHref = (
    schoolUuid: string,
    policy: SchoolPolicy,
) => {
    if (canAccessSchoolSettings(policy)) {
        return schoolRoutes.schoolData.format({ schoolUuid });
    }

    if (canAccessSchoolWorkingHours(policy)) {
        return schoolRoutes.schoolWorkingHours.format({ schoolUuid });
    }

    if (canAccessSchoolCalendar(policy)) {
        return schoolRoutes.schoolCalendar.format({ schoolUuid });
    }

    if (canAccessMyAvailability(policy)) {
        return schoolRoutes.mySchedule.format({ schoolUuid });
    }

    return schoolRoutes.announcements.format({ schoolUuid });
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

export const canAccessSchoolOperations = (policy: SchoolPolicy) =>
    canAccessStudentOperations(policy) ||
    canAccessFirstLessonPlanning(policy) ||
    canAccessLessonSettlements(policy);

export const getDefaultStudentAreaHref = (
    schoolUuid: string,
    policy: SchoolPolicy,
) => {
    if (canAccessStudentList(policy)) {
        return schoolRoutes.students.format({ schoolUuid });
    }

    if (canAccessStudentDocuments(policy)) {
        return schoolRoutes.documents.format({ schoolUuid });
    }

    if (canAccessStudentExams(policy)) {
        return schoolRoutes.exams.format({ schoolUuid });
    }

    return schoolRoutes.students.format({ schoolUuid });
};
