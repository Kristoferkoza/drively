import type { WorkPermissions } from '@/lib/work-permissions/schemas';

import type { SchoolDetails } from './schemas';

const instructorSchoolPermissions: WorkPermissions = {
    // Lessons & instructor workflow
    canTeachLessons: true,
    canViewLessons: true,
    canManageLessons: false,
    canManageOwnAvailability: true,
    canManageAllAvailability: false,

    // Students
    canViewStudents: true,
    canManageStudents: false,
    canViewStudentDocuments: true,
    canManageStudentDocuments: false,
    canManageStudentEnrollments: false,

    // Staff
    canViewStaff: false,
    canManageStaff: false,
    canManageStaffPermissions: false,

    // Vehicles
    canViewVehicles: true,
    canManageVehicles: false,

    // Announcements & internal communication
    canViewAnnouncements: true,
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
    canViewOwnSettlements: true,

    // School configuration
    canViewSchoolSettings: true,
    canEditSchoolSettings: false,
};

const managerSchoolPermissions: WorkPermissions = {
    // Lessons & instructor workflow
    canTeachLessons: true,
    canViewLessons: true,
    canManageLessons: true,
    canManageOwnAvailability: true,
    canManageAllAvailability: true,

    // Students
    canViewStudents: true,
    canManageStudents: true,
    canViewStudentDocuments: true,
    canManageStudentDocuments: true,
    canManageStudentEnrollments: true,

    // Staff
    canViewStaff: true,
    canManageStaff: true,
    canManageStaffPermissions: true,

    // Vehicles
    canViewVehicles: true,
    canManageVehicles: true,

    // Announcements & internal communication
    canViewAnnouncements: true,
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
    canViewOwnSettlements: true,

    // School configuration
    canViewSchoolSettings: true,
    canEditSchoolSettings: true,
};

export const schoolMembership1: SchoolDetails = {
    uuid: '2a8b4a2a-1c5a-4b1b-9f61-1c9b0f7d2f10',
    schoolName: 'OSK AutoStart',
    city: 'Kraków',
    street: 'ul. Karmelicka 12',
    postalCode: '31-128',
    phone: '+48 12 345 67 89',
    email: 'kontakt@osk-autostart.pl',
    permissions: { ...instructorSchoolPermissions },
};

export const schoolMembership2: SchoolDetails = {
    uuid: '7fd7b28b-9c8b-4b1f-9c0a-5f2c7f5e9b31',
    schoolName: 'Ośrodek Szkolenia Kierowców V-Max',
    city: 'Warszawa',
    street: 'ul. Marszałkowska 87',
    postalCode: '00-683',
    phone: '+48 22 456 78 90',
    email: 'biuro@osk-vmax.pl',
    permissions: { ...managerSchoolPermissions },
};

export const schoolDetailsMock: SchoolDetails[] = [
    schoolMembership1,
    schoolMembership2,
];

export const getSchoolByUuid = (
    uuid: string,
    items: SchoolDetails[] = schoolDetailsMock,
): SchoolDetails | undefined => items.find((s) => s.uuid === uuid);
