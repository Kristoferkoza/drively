import type { WorkPermissions } from '@/lib/work-permissions';

import type { Staff } from './schemas';

const fullAccessPermissions: WorkPermissions = {
    // Lessons & instructor workflow
    canTeachLessons: true,
    canViewLessons: true,
    canManageLessons: true,
    canManageAvailability: true,

    // Students
    canViewStudents: true,
    canManageStudents: true,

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

const instructorPermissions: WorkPermissions = {
    // Lessons & instructor workflow
    canTeachLessons: true,
    canViewLessons: true,
    canManageLessons: false,
    canManageAvailability: false,

    // Students
    canViewStudents: true,
    canManageStudents: false,

    // Staff
    canViewStaff: true,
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

const officeStaffPermissions: WorkPermissions = {
    // Lessons & instructor workflow
    canTeachLessons: false,
    canViewLessons: true,
    canManageLessons: true,
    canManageAvailability: false,

    // Students
    canViewStudents: true,
    canManageStudents: true,

    // Staff
    canViewStaff: false,
    canManageStaff: false,
    canManageStaffPermissions: false,

    // Vehicles
    canViewVehicles: false,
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
    canViewSchoolSettings: false,
    canEditSchoolSettings: false,
};

export const exampleStaff: Staff = {
    items: [
        {
            uuid: '550e8400-e29b-41d4-a716-446655440000',
            firstName: 'Jan',
            lastName: 'Kowalski',
            fullName: 'Jan Kowalski',
            permissions: fullAccessPermissions,
            schoolUuid: '7fd7b28b-9c8b-4b1f-9c0a-5f2c7f5e9b31',
            joinDate: new Date('2026-03-22'),
            isPresent: true,
        },
        {
            uuid: '550e8400-e29b-41d4-a716-446655440001',
            firstName: 'Anna',
            lastName: 'Nowak',
            fullName: 'Anna Nowak',
            permissions: instructorPermissions,
            schoolUuid: '7fd7b28b-9c8b-4b1f-9c0a-5f2c7f5e9b31',
            joinDate: new Date('2025-11-14'),
            isPresent: true,
        },
        {
            uuid: '550e8400-e29b-41d4-a716-446655440002',
            firstName: 'Piotr',
            lastName: 'Wiśniewski',
            fullName: 'Piotr Wiśniewski',
            permissions: officeStaffPermissions,
            schoolUuid: '7fd7b28b-9c8b-4b1f-9c0a-5f2c7f5e9b31',
            joinDate: new Date('2026-01-17'),
            isPresent: false,
        },
        {
            uuid: '550e8400-e29b-41d4-a716-446655440003',
            firstName: 'Katarzyna',
            lastName: 'Wójcik',
            fullName: 'Katarzyna Wójcik',
            permissions: instructorPermissions,
            schoolUuid: '7fd7b28b-9c8b-4b1f-9c0a-5f2c7f5e9b31',
            joinDate: new Date('2024-09-02'),
            isPresent: true,
        },
        {
            uuid: '550e8400-e29b-41d4-a716-446655440004',
            firstName: 'Michał',
            lastName: 'Lewandowski',
            fullName: 'Michał Lewandowski',
            permissions: instructorPermissions,
            schoolUuid: '7fd7b28b-9c8b-4b1f-9c0a-5f2c7f5e9b31',
            joinDate: new Date('2025-06-10'),
            isPresent: false,
        },
        {
            uuid: '550e8400-e29b-41d4-a716-446655440005',
            firstName: 'Magdalena',
            lastName: 'Zielińska',
            fullName: 'Magdalena Zielińska',
            permissions: officeStaffPermissions,
            schoolUuid: '7fd7b28b-9c8b-4b1f-9c0a-5f2c7f5e9b31',
            joinDate: new Date('2025-02-21'),
            isPresent: true,
        },
        {
            uuid: '550e8400-e29b-41d4-a716-446655440006',
            firstName: 'Tomasz',
            lastName: 'Szymański',
            fullName: 'Tomasz Szymański',
            permissions: instructorPermissions,
            schoolUuid: '7fd7b28b-9c8b-4b1f-9c0a-5f2c7f5e9b31',
            joinDate: new Date('2023-12-01'),
            isPresent: true,
        },
        {
            uuid: '550e8400-e29b-41d4-a716-446655440007',
            firstName: 'Agnieszka',
            lastName: 'Dąbrowska',
            fullName: 'Agnieszka Dąbrowska',
            permissions: officeStaffPermissions,
            schoolUuid: '7fd7b28b-9c8b-4b1f-9c0a-5f2c7f5e9b31',
            joinDate: new Date('2026-02-05'),
            isPresent: true,
        },
        {
            uuid: '550e8400-e29b-41d4-a716-446655440008',
            firstName: 'Paweł',
            lastName: 'Kamiński',
            fullName: 'Paweł Kamiński',
            permissions: fullAccessPermissions,
            schoolUuid: '7fd7b28b-9c8b-4b1f-9c0a-5f2c7f5e9b31',
            joinDate: new Date('2024-04-18'),
            isPresent: false,
        },
    ],
    totalCount: 9,
};
