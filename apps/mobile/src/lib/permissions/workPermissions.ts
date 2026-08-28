import { z } from 'zod';

// Mirror of the backend source of truth: apps/backend/apps/schools/permissions.py
// (WORK_PERMISSION_LABELS). The backend resolves each staff membership's preset
// + overrides into a `permissions` map and sends it down; mobile only reads it,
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
    'canViewReviews',
    'canManageReviews',
    'canViewFinances',
    'canManageFinances',
    'canViewSchoolSettings',
    'canEditSchoolSettings',
    'canSignCompletionCertificate',
    'canManageSchoolOperations',
] as const;

export type WorkPermissionKey = (typeof WORK_PERMISSION_KEYS)[number];

// A complete permission map: every known key present as a boolean.
export type WorkPermissions = Record<WorkPermissionKey, boolean>;

// All-false default, the safe baseline when a user has no membership / no access.
export const EMPTY_WORK_PERMISSIONS: WorkPermissions = Object.fromEntries(
    WORK_PERMISSION_KEYS.map((key) => [key, false]),
) as WorkPermissions;

// Validates the backend `permissions` map and normalizes it to a full map with
// every key present (unknown keys dropped, missing keys default to false),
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

export const capabilitiesSchema = z.object({
    modules: z.record(
        z.string(),
        z.object({ view: z.boolean(), manage: z.boolean() }),
    ),
    actions: z.record(z.string(), z.boolean()),
});

// SHELL-01: the panel's module registry, resolved and ordered by the backend
// (apps/schools/modules.py). Only the modules this membership reaches arrive,
// so mobile never re-decides who sees a section, it decides how to draw one.
const schoolModuleSchema = z.object({
    key: z.string(),
    label: z.string(),
    description: z.string(),
    icon: z.string(),
    platforms: z.array(z.string()),
});

export const schoolModulesSchema = z.array(schoolModuleSchema);

export type SchoolModule = z.infer<typeof schoolModuleSchema>;

export type Capabilities = z.infer<typeof capabilitiesSchema>;

// Which of the school's records a membership reaches. Replaces roleLabel, which
// was a role inferred from the map above and moved whenever an unrelated key was
// granted. This is a stored field; the phone renders it, it never derives it.
export const dataScopeSchema = z.enum(['own', 'branches', 'school']);

export type DataScope = z.infer<typeof dataScopeSchema>;

export const DATA_SCOPE_LABELS: Record<DataScope, string> = {
    own: 'Tylko własne',
    branches: 'Wybrane oddziały',
    school: 'Cała szkoła',
};
