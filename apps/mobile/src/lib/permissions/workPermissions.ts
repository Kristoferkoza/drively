import { z } from 'zod';

// Mirror of the backend source of truth: apps/backend/apps/schools/permissions.py
// (WORK_PERMISSION_LABELS). The backend resolves each staff membership's preset
// + overrides into a `permissions` map and sends it down; mobile only reads it —
// it never recomputes presets (the backend stays authoritative). Keep this list
// in sync with the backend; the pass-through order matches the Python dict.
export const WORK_PERMISSION_KEYS = [
    'canTeachLessons',
    'canViewLessons',
    'canManageLessons',
    'canViewLessonDocumentation',
    'canEditLessonDocumentation',
    'canSignLessonDocumentation',
    'canViewTeachingNotes',
    'canEditTeachingNotes',
    'canExportLessonDocumentation',
    'canViewLessonDocumentationAuditLog',
    'canCorrectLessonDocumentation',
    'canManageAvailability',
    'canViewStudents',
    'canManageStudents',
    'canViewExams',
    'canManageExams',
    'canViewDocuments',
    'canManageDocuments',
    'canViewStaff',
    'canManageStaff',
    'canManageStaffPermissions',
    'canViewVehicles',
    'canManageVehicles',
    'canManageAnnouncements',
    'canViewPricing',
    'canManagePricing',
    'canManageCourseCatalog',
    'canViewReviews',
    'canManageReviews',
    'canViewReports',
    'canExportReports',
    'canViewFinances',
    'canManageFinances',
    'canViewSchoolSettings',
    'canEditSchoolSettings',
] as const;

export type WorkPermissionKey = (typeof WORK_PERMISSION_KEYS)[number];

// A complete permission map: every known key present as a boolean.
export type WorkPermissions = Record<WorkPermissionKey, boolean>;

// All-false default, the safe baseline when a user has no membership / no access.
export const EMPTY_WORK_PERMISSIONS: WorkPermissions = Object.fromEntries(
    WORK_PERMISSION_KEYS.map((key) => [key, false]),
) as WorkPermissions;

// Validates the backend `permissions` map and normalizes it to a full map with
// every key present (unknown keys dropped, missing keys default to false) —
// mirrors the backend's normalize_work_permissions so callers can index any key
// safely. Input may be partial or null.
export const workPermissionsSchema = z
    .record(z.string(), z.boolean())
    .nullish()
    .transform((source) => {
        const raw = source ?? {};
        return WORK_PERMISSION_KEYS.reduce((acc, key) => {
            acc[key] = raw[key] === true;
            return acc;
        }, {} as WorkPermissions);
    });

export function hasPermission(
    permissions: WorkPermissions,
    key: WorkPermissionKey,
): boolean {
    return permissions[key] === true;
}

export function hasAnyPermission(
    permissions: WorkPermissions,
    keys: readonly WorkPermissionKey[],
): boolean {
    return keys.some((key) => permissions[key] === true);
}

export function hasAllPermissions(
    permissions: WorkPermissions,
    keys: readonly WorkPermissionKey[],
): boolean {
    return keys.every((key) => permissions[key] === true);
}
