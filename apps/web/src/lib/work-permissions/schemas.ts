import z from 'zod';

export const workPermissionsSchema = z.object({
    // Lessons & instructor workflow
    canTeachLessons: z.boolean(), // Allows the employee to conduct assigned driving lessons.
    canViewLessons: z.boolean(), // Allows access to lesson schedules and lesson details.
    canManageLessons: z.boolean(), // Allows creating, editing, assigning, canceling, and rescheduling lessons.
    canViewLessonDocumentation: z.boolean(), // Allows viewing official lesson documentation entries.
    canEditLessonDocumentation: z.boolean(), // Allows editing, correcting, exporting and reading the audit log of lesson documentation.
    canSignLessonDocumentation: z.boolean(), // Allows signing or confirming lesson documentation.
    canViewTeachingNotes: z.boolean(), // Allows viewing internal teaching notes.
    canEditTeachingNotes: z.boolean(), // Allows editing internal teaching notes.
    canManageAvailability: z.boolean(), // Allows editing availability for other instructors or staff.

    // Students
    canViewStudents: z.boolean(), // Allows access to student lists, profiles, and learning progress.
    canManageStudents: z.boolean(), // Allows creating and editing student data and handling student lifecycle actions.
    canViewDocuments: z.boolean(), // Allows access to candidate document checklists and verification status.
    canManageDocuments: z.boolean(), // Allows updating received, correction, and accepted document statuses.
    canViewExams: z.boolean(), // Allows viewing internal and WORD exam statuses for students.
    canManageExams: z.boolean(), // Allows creating and updating internal and WORD exam statuses.

    // Staff
    canViewStaff: z.boolean(), // Allows access to staff lists, profiles, and roles.
    canManageStaff: z.boolean(), // Allows creating, editing, deactivating, and organizing staff accounts.
    canManageStaffPermissions: z.boolean(), // Allows granting and changing permissions for employees.

    // Vehicles
    canViewVehicles: z.boolean(), // Allows access to the vehicle fleet, statuses, and assignments.
    canManageVehicles: z.boolean(), // Allows adding, editing, servicing, and assigning vehicles.

    // Announcements & internal communication
    canManageAnnouncements: z.boolean(), // Allows creating, editing, publishing, and deleting announcements.

    // Pricing & course offer
    canViewPricing: z.boolean(), // Allows viewing pricing, packages, and course offer details.
    canManagePricing: z.boolean(), // Allows editing pricing, packages, discounts, the course catalog and offer configuration.

    // Reviews & quality metrics
    canViewReviews: z.boolean(), // Allows viewing opinions, ratings, and quality feedback.
    canManageReviews: z.boolean(), // Allows moderating reviews or publishing official responses.

    // Finances
    canViewFinances: z.boolean(), // Allows access to revenue, payment, and finance-related data.
    canManageFinances: z.boolean(), // Allows recording payments, issuing corrections, and managing financial operations.

    // School configuration
    canViewSchoolSettings: z.boolean(), // Allows access to school configuration and organizational settings.
    canEditSchoolSettings: z.boolean(), // Allows changing school settings, policies, and key configuration values.

    // Statutory / whole-school operations, separate from the
    // `isManager` role badge: neither grants anything on its own.
    canSignCompletionCertificate: z.boolean(), // Allows signing the statutory training completion certificate (art. 27).
    canManageSchoolOperations: z.boolean(), // Allows closing a course and receiving the weekly school report. Reach is the data scope, not this key.
});

export type WorkPermissions = z.infer<typeof workPermissionsSchema>;

// Which of the school's records a membership reaches. Replaces the inferred
// role label and its four attributes: those were computed from the permission
// map, so granting one unrelated key silently widened what a person could see.
export const dataScopeSchema = z.enum(['own', 'branches', 'school']);

export type DataScope = z.infer<typeof dataScopeSchema>;

export const DATA_SCOPE_LABELS: Record<DataScope, string> = {
    own: 'Tylko własne',
    branches: 'Wybrane oddziały',
    school: 'Cała szkoła',
};

// Said beside a count read over the viewer's whole reach, which no list filter narrows.
export const DATA_SCOPE_COUNT_NOTES: Record<DataScope, string> = {
    own: 'Liczone dla Twoich kursantów.',
    branches: 'Liczone dla kursantów Twoich oddziałów.',
    school: 'Liczone dla całej szkoły.',
};

// The panel's module registry, resolved and ordered by the backend. Only the
// modules this membership reaches are sent, so the client never re-decides who
// sees a tile, it decides how to draw one.
const schoolModuleSchema = z.object({
    key: z.string(),
    label: z.string(),
    description: z.string(),
    icon: z.string(),
    platforms: z.array(z.string()),
});

export const schoolModulesSchema = z.array(schoolModuleSchema);

export type SchoolModule = z.infer<typeof schoolModuleSchema>;

export const capabilitiesSchema = z.object({
    modules: z.record(
        z.string(),
        z.object({ view: z.boolean(), manage: z.boolean() }),
    ),
    actions: z.record(z.string(), z.boolean()),
});

export type Capabilities = z.infer<typeof capabilitiesSchema>;
