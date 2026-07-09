import type { WorkPermissions } from './schemas';
import { hasPermission, type PermissionKey } from './utils';

export type PermissionGroupKey =
    | 'lessonView'
    | 'lessonManage'
    | 'lessonDocumentationView'
    | 'lessonDocumentationEdit'
    | 'lessonTeachingNoteView'
    | 'lessonTeachingNoteEdit'
    | 'lessonDocumentationExport'
    | 'lessonDocumentationAuditLogView'
    | 'lessonDocumentationCorrect'
    | 'studentView'
    | 'studentManage'
    | 'documentView'
    | 'documentManage'
    | 'examView'
    | 'examManage'
    | 'staffView'
    | 'staffManage'
    | 'vehicleView'
    | 'vehicleManage'
    | 'pricingView'
    | 'pricingManage'
    | 'reviewView'
    | 'reportView'
    | 'financeView'
    | 'schoolSettingsView'
    | 'availabilityView'
    | 'instructorAvailabilityManage'
    | 'schoolAvailabilityManage';

export type SchoolSectionKey =
    | 'lessons'
    | 'students'
    | 'documents'
    | 'exams'
    | 'staff'
    | 'vehicles'
    | 'pricing'
    | 'reviews'
    | 'reports'
    | 'finances'
    | 'settings'
    | 'availability';

const getPermissionGroupKeys = (
    group: PermissionGroupKey,
): readonly PermissionKey[] => {
    switch (group) {
        case 'lessonView':
            return ['canTeachLessons', 'canViewLessons', 'canManageLessons'];
        case 'lessonManage':
            return ['canManageLessons'];
        case 'lessonDocumentationView':
            return [
                'canViewLessonDocumentation',
                'canManageLessons',
                'canTeachLessons',
            ];
        case 'lessonDocumentationEdit':
            return ['canEditLessonDocumentation', 'canManageLessons'];
        case 'lessonTeachingNoteView':
            return [
                'canViewTeachingNotes',
                'canManageLessons',
                'canTeachLessons',
            ];
        case 'lessonTeachingNoteEdit':
            return [
                'canEditTeachingNotes',
                'canManageLessons',
                'canTeachLessons',
            ];
        case 'lessonDocumentationExport':
            return ['canExportLessonDocumentation', 'canManageLessons'];
        case 'lessonDocumentationAuditLogView':
            return ['canViewLessonDocumentationAuditLog', 'canManageLessons'];
        case 'lessonDocumentationCorrect':
            return ['canCorrectLessonDocumentation', 'canManageLessons'];
        case 'studentView':
            return ['canViewStudents', 'canManageStudents'];
        case 'studentManage':
            return ['canManageStudents'];
        case 'documentView':
            return [
                'canViewDocuments',
                'canManageDocuments',
                'canViewStudents',
                'canManageStudents',
            ];
        case 'documentManage':
            return ['canManageDocuments', 'canManageStudents'];
        case 'examView':
            return [
                'canViewExams',
                'canManageExams',
                'canViewStudents',
                'canManageStudents',
            ];
        case 'examManage':
            return ['canManageExams', 'canManageStudents'];
        case 'staffView':
            return [
                'canViewStaff',
                'canManageStaff',
                'canManageStaffPermissions',
            ];
        case 'staffManage':
            return ['canManageStaff', 'canManageStaffPermissions'];
        case 'vehicleView':
            return ['canViewVehicles', 'canManageVehicles'];
        case 'vehicleManage':
            return ['canManageVehicles'];
        case 'pricingView':
            return [
                'canViewPricing',
                'canManagePricing',
                'canManageCourseCatalog',
            ];
        case 'pricingManage':
            return ['canManagePricing', 'canManageCourseCatalog'];
        case 'reviewView':
            return ['canViewReviews', 'canManageReviews'];
        case 'reportView':
            return ['canViewReports', 'canExportReports'];
        case 'financeView':
            return ['canViewFinances', 'canManageFinances'];
        case 'schoolSettingsView':
            return ['canViewSchoolSettings', 'canEditSchoolSettings'];
        case 'availabilityView':
            return [
                'canTeachLessons',
                'canManageAvailability',
                'canViewSchoolSettings',
                'canEditSchoolSettings',
            ];
        case 'instructorAvailabilityManage':
            return ['canTeachLessons', 'canManageAvailability'];
        case 'schoolAvailabilityManage':
            return ['canManageAvailability', 'canEditSchoolSettings'];
    }
};

export const hasAnyPermission = (
    permissions: WorkPermissions,
    permissionKeys: readonly PermissionKey[],
): boolean =>
    permissionKeys.some((permissionKey) =>
        hasPermission(permissions, permissionKey),
    );

export const hasAllPermissions = (
    permissions: WorkPermissions,
    permissionKeys: readonly PermissionKey[],
): boolean =>
    permissionKeys.every((permissionKey) =>
        hasPermission(permissions, permissionKey),
    );

export const hasPermissionGroup = (
    permissions: WorkPermissions,
    group: PermissionGroupKey,
): boolean => hasAnyPermission(permissions, getPermissionGroupKeys(group));

export const canAccessSchoolSection = (
    permissions: WorkPermissions,
    section: SchoolSectionKey,
): boolean => {
    switch (section) {
        case 'lessons':
            return hasPermissionGroup(permissions, 'lessonView');
        case 'students':
            return hasPermissionGroup(permissions, 'studentView');
        case 'documents':
            return hasPermissionGroup(permissions, 'documentView');
        case 'exams':
            return hasPermissionGroup(permissions, 'examView');
        case 'staff':
            return hasPermissionGroup(permissions, 'staffView');
        case 'vehicles':
            return hasPermissionGroup(permissions, 'vehicleView');
        case 'pricing':
            return hasPermissionGroup(permissions, 'pricingView');
        case 'reviews':
            return hasPermissionGroup(permissions, 'reviewView');
        case 'reports':
            return hasPermissionGroup(permissions, 'reportView');
        case 'finances':
            return hasPermissionGroup(permissions, 'financeView');
        case 'settings':
            return hasPermissionGroup(permissions, 'schoolSettingsView');
        case 'availability':
            return hasPermissionGroup(permissions, 'availabilityView');
    }
};
