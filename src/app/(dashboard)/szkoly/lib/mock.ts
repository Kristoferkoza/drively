import type { WorkPermissions } from '@/lib/work-permissions/schemas';

import type { SchoolMemberships } from './schemas';

const instructorMembershipPermissions: WorkPermissions = {
    // Lessons & instructor workflow
    canTeachLessons: true,
    canViewLessons: true,
    canManageLessons: false,
    canManageAvailability: false,

    // Students
    canViewStudents: true,
    canManageStudents: false,
    canViewDocuments: true,
    canManageDocuments: false,

    // Exams
    canViewExams: true,
    canManageExams: false,

    // Staff
    canViewStaff: false,
    canManageStaff: false,
    canManageStaffPermissions: false,

    // Vehicles
    canViewVehicles: true,
    canManageVehicles: false,

    // Announcements & internal communication
    canManageAnnouncements: false,

    // Pricing & course offer
    canViewPricing: true,
    canManagePricing: false,
    canManageCourseCatalog: false,

    // Reviews & quality metrics
    canViewReviews: true,
    canManageReviews: false,

    // Reports & analytics
    canViewReports: false,
    canExportReports: false,

    // Finances
    canViewFinances: false,
    canManageFinances: false,

    // School configuration
    canViewSchoolSettings: true,
    canEditSchoolSettings: false,
};

const managerMembershipPermissions: WorkPermissions = {
    // Lessons & instructor workflow
    canTeachLessons: true,
    canViewLessons: true,
    canManageLessons: true,
    canManageAvailability: true,

    // Students
    canViewStudents: true,
    canManageStudents: true,
    canViewDocuments: true,
    canManageDocuments: true,

    // Exams
    canViewExams: true,
    canManageExams: true,

    // Staff
    canViewStaff: true,
    canManageStaff: true,
    canManageStaffPermissions: true,

    // Vehicles
    canViewVehicles: true,
    canManageVehicles: true,

    // Announcements & internal communication
    canManageAnnouncements: true,

    // Pricing & course offer
    canViewPricing: true,
    canManagePricing: true,
    canManageCourseCatalog: true,

    // Reviews & quality metrics
    canViewReviews: true,
    canManageReviews: true,

    // Reports & analytics
    canViewReports: true,
    canExportReports: true,

    // Finances
    canViewFinances: true,
    canManageFinances: true,

    // School configuration
    canViewSchoolSettings: true,
    canEditSchoolSettings: true,
};

export const mockSchoolMemberships: SchoolMemberships = [
    {
        uuid: '2a8b4a2a-1c5a-4b1b-9f61-1c9b0f7d2f10',
        schoolName: 'OSK AutoStart',
        city: 'Kraków',
        permissions: { ...instructorMembershipPermissions },
    },
    {
        uuid: '7fd7b28b-9c8b-4b1f-9c0a-5f2c7f5e9b31',
        schoolName: 'Ośrodek Szkolenia Kierowców V-Max',
        city: 'Warszawa',
        permissions: { ...managerMembershipPermissions },
    },
];
