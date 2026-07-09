import { schoolRoutes } from '@/lib/routes';
import { canAccessSchoolSection } from '@/lib/work-permissions/access';
import type { WorkPermissions } from '@/lib/work-permissions/schemas';

import type { SchoolFinanceTabKey } from './schoolAreaNavigationTypes';

export const canAccessStudentOperations = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'students') &&
    permissions.canManageStudents;

export const canAccessSchoolProfileArea = () => true;

export const canAccessSchoolSettings = (permissions: WorkPermissions) =>
    permissions.canViewSchoolSettings || permissions.canEditSchoolSettings;

export const canAccessSchoolWorkingHours = (permissions: WorkPermissions) =>
    permissions.canManageAvailability;

export const canAccessMyAvailability = (permissions: WorkPermissions) =>
    permissions.canTeachLessons || permissions.canManageAvailability;

export const canAccessSchoolCalendar = (permissions: WorkPermissions) =>
    canAccessSchoolWorkingHours(permissions);

export const canAccessStudentList = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'students');

export const canAccessStudentDocuments = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'documents');

export const canAccessStudentExams = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'exams');

export const canAccessStudentArea = (permissions: WorkPermissions) =>
    canAccessStudentList(permissions) ||
    canAccessStudentDocuments(permissions) ||
    canAccessStudentExams(permissions);

export const canAccessMessagesArea = (permissions: WorkPermissions) =>
    permissions.canManageStudents || permissions.canTeachLessons;

export const canAccessLessonArea = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'lessons');

export const canAccessStaffArea = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'staff');

export const canAccessVehicleArea = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'vehicles');

export const canAccessFinanceArea = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'finances');

export const canAccessQualityArea = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'reviews');

export const canAccessFinanceOffer = (permissions: WorkPermissions) =>
    canAccessFinanceArea(permissions) ||
    canAccessSchoolSection(permissions, 'pricing');

export const canAccessFinanceTab = (
    permissions: WorkPermissions,
    tab: SchoolFinanceTabKey,
) => {
    switch (tab) {
        case 'overview':
        case 'payments':
        case 'settlements':
            return canAccessFinanceArea(permissions);
        case 'offer':
            return canAccessFinanceOffer(permissions);
    }
};

export const getDefaultFinanceAreaHref = (
    schoolUuid: string,
    permissions: WorkPermissions,
) => {
    if (canAccessFinanceArea(permissions)) {
        return schoolRoutes.finances.format({ schoolUuid });
    }

    if (canAccessFinanceOffer(permissions)) {
        return schoolRoutes.financeOffer.format({ schoolUuid });
    }

    return schoolRoutes.finances.format({ schoolUuid });
};

export const getDefaultSchoolProfileAreaHref = (
    schoolUuid: string,
    permissions: WorkPermissions,
) => {
    if (canAccessSchoolSettings(permissions)) {
        return schoolRoutes.schoolData.format({ schoolUuid });
    }

    if (canAccessSchoolWorkingHours(permissions)) {
        return schoolRoutes.schoolWorkingHours.format({ schoolUuid });
    }

    if (canAccessSchoolCalendar(permissions)) {
        return schoolRoutes.schoolCalendar.format({ schoolUuid });
    }

    if (canAccessMyAvailability(permissions)) {
        return schoolRoutes.mySchedule.format({ schoolUuid });
    }

    return schoolRoutes.announcements.format({ schoolUuid });
};

export const canAccessPendingStaffRequests = (permissions: WorkPermissions) =>
    permissions.canManageStaff || permissions.canManageStaffPermissions;

export const canAccessWaitingInstructorQueue = (permissions: WorkPermissions) =>
    canAccessStudentList(permissions) && permissions.canManageStudents;

export const canAccessFirstLessonPlanning = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'students') &&
    canAccessSchoolSection(permissions, 'lessons') &&
    (permissions.canManageLessons || permissions.canManageStudents);

export const canAccessLessonSettlements = (permissions: WorkPermissions) =>
    permissions.canTeachLessons || permissions.canManageLessons;

export const canAccessOutstandingDocs = (permissions: WorkPermissions) =>
    permissions.canViewLessonDocumentation ||
    permissions.canManageLessons ||
    permissions.canTeachLessons;

export const canAccessSchoolOperations = (permissions: WorkPermissions) =>
    canAccessStudentOperations(permissions) ||
    canAccessFirstLessonPlanning(permissions) ||
    canAccessLessonSettlements(permissions);

export const getDefaultStudentAreaHref = (
    schoolUuid: string,
    permissions: WorkPermissions,
) => {
    if (canAccessStudentList(permissions)) {
        return schoolRoutes.students.format({ schoolUuid });
    }

    if (canAccessStudentDocuments(permissions)) {
        return schoolRoutes.documents.format({ schoolUuid });
    }

    if (canAccessStudentExams(permissions)) {
        return schoolRoutes.exams.format({ schoolUuid });
    }

    return schoolRoutes.students.format({ schoolUuid });
};
