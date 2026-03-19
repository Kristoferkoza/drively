import z from 'zod';

export const workPermissionsSchema = z.object({
    // Lessons & instructor workflow
    canTeachLessons: z.boolean(), // Allows the employee to conduct assigned driving lessons.
    canViewLessons: z.boolean(), // Allows access to lesson schedules and lesson details.
    canManageLessons: z.boolean(), // Allows creating, editing, assigning, canceling, and rescheduling lessons.
    canManageOwnAvailability: z.boolean(), // Allows updating the employee's own working availability.
    canManageAllAvailability: z.boolean(), // Allows editing availability for other instructors or staff.

    // Students
    canViewStudents: z.boolean(), // Allows access to student lists, profiles, and learning progress.
    canManageStudents: z.boolean(), // Allows creating and editing student data and handling student lifecycle actions.
    canViewStudentDocuments: z.boolean(), // Allows viewing student-related documents, forms, and attachments.
    canManageStudentDocuments: z.boolean(), // Allows uploading, editing, or removing student documents.
    canManageStudentEnrollments: z.boolean(), // Allows assigning students to courses, groups, or learning paths.

    // Staff
    canViewStaff: z.boolean(), // Allows access to staff lists, profiles, and roles.
    canManageStaff: z.boolean(), // Allows creating, editing, deactivating, and organizing staff accounts.
    canManageStaffPermissions: z.boolean(), // Allows granting and changing permissions for employees.

    // Vehicles
    canViewVehicles: z.boolean(), // Allows access to the vehicle fleet, statuses, and assignments.
    canManageVehicles: z.boolean(), // Allows adding, editing, servicing, and assigning vehicles.

    // Announcements & internal communication
    canViewAnnouncements: z.boolean(), // Allows reading school announcements and internal notices.
    canManageAnnouncements: z.boolean(), // Allows creating, editing, publishing, and deleting announcements.

    // Pricing & course offer
    canViewPricing: z.boolean(), // Allows viewing pricing, packages, and course offer details.
    canManagePricing: z.boolean(), // Allows editing pricing, packages, discounts, and offer configuration.
    canManageCourseCatalog: z.boolean(), // Allows managing course types, categories, and training variants.

    // Reviews & quality metrics
    canViewReviews: z.boolean(), // Allows viewing opinions, ratings, and quality feedback.
    canManageReviews: z.boolean(), // Allows moderating reviews or publishing official responses.

    // Reports & analytics
    canViewReports: z.boolean(), // Allows access to operational and performance reports.
    canExportReports: z.boolean(), // Allows exporting reports and analytics data outside the system.

    // Finances
    canViewFinances: z.boolean(), // Allows access to revenue, payment, and finance-related data.
    canManageFinances: z.boolean(), // Allows recording payments, issuing corrections, and managing financial operations.
    canViewOwnSettlements: z.boolean(), // Allows the employee to view only their own earnings or settlements.

    // School configuration
    canViewSchoolSettings: z.boolean(), // Allows access to school configuration and organizational settings.
    canEditSchoolSettings: z.boolean(), // Allows changing school settings, policies, and key configuration values.
});

export type WorkPermissions = z.infer<typeof workPermissionsSchema>;
