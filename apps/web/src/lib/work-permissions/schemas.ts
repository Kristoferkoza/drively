import z from 'zod';

export const workPermissionsSchema = z.object({
    // Lessons & instructor workflow
    canTeachLessons: z.boolean(), // Allows the employee to conduct assigned driving lessons.
    canViewLessons: z.boolean(), // Allows access to lesson schedules and lesson details.
    canManageLessons: z.boolean(), // Allows creating, editing, assigning, canceling, and rescheduling lessons.
    canViewLessonDocumentation: z.boolean(), // Allows viewing official lesson documentation entries.
    canEditLessonDocumentation: z.boolean(), // Allows editing lesson documentation before it is locked.
    canSignLessonDocumentation: z.boolean(), // Allows signing or confirming lesson documentation.
    canViewTeachingNotes: z.boolean(), // Allows viewing internal teaching notes.
    canEditTeachingNotes: z.boolean(), // Allows editing internal teaching notes.
    canExportLessonDocumentation: z.boolean(), // Allows exporting lesson documentation outside the app.
    canViewLessonDocumentationAuditLog: z.boolean(), // Allows viewing lesson documentation audit log.
    canCorrectLessonDocumentation: z.boolean(), // Allows requesting corrections for signed or locked lesson documentation.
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
    canManagePricing: z.boolean(), // Allows editing pricing, packages, discounts, and offer configuration.
    canManageCourseCatalog: z.boolean(), // Allows managing course types, categories, and training variants.

    // Reviews & quality metrics
    canViewReviews: z.boolean(), // Allows viewing opinions, ratings, and quality feedback.
    canManageReviews: z.boolean(), // Allows moderating reviews or publishing official responses.

    // Finances
    canViewFinances: z.boolean(), // Allows access to revenue, payment, and finance-related data.
    canManageFinances: z.boolean(), // Allows recording payments, issuing corrections, and managing financial operations.

    // School configuration
    canViewSchoolSettings: z.boolean(), // Allows access to school configuration and organizational settings.
    canEditSchoolSettings: z.boolean(), // Allows changing school settings, policies, and key configuration values.

    // Statutory / whole-school operations (QA-SEC-003), separate from the
    // `isManager` role badge: neither grants anything on its own.
    canSignCompletionCertificate: z.boolean(), // Allows signing the statutory training completion certificate (art. 27).
    canManageSchoolOperations: z.boolean(), // Allows closing a course, reaching the whole school in the object-scope engine, and receiving the weekly school report.
});

export type WorkPermissions = z.infer<typeof workPermissionsSchema>;

// ABAC-01 slice 6 (expand): authorization the backend now resolves server-side.
// Emitted alongside the raw `permissions` dict on the session membership
// endpoints; consumers keep deriving locally until the contract slice.
export const roleAttributesSchema = z.object({
    isOwner: z.boolean(),
    isManager: z.boolean(),
    isOffice: z.boolean(),
    isInstructor: z.boolean(),
});

// SHELL-01: the panel's module registry, resolved and ordered by the backend
// (apps/schools/modules.py). Only the modules this membership reaches are sent,
// so the client never re-decides who sees a tile, it decides how to draw one.
// `icon` is a lucide identifier resolved per platform; `platforms` carries the
// deliberate web/mobile differences the registry documents.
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
