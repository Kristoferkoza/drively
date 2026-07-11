import {
    EMPTY_WORK_PERMISSIONS,
    WORK_PERMISSION_KEYS,
    hasAllPermissions,
    hasAnyPermission,
    hasPermission,
    workPermissionsSchema,
} from './workPermissions';

describe('workPermissionsSchema', () => {
    it('normalizes a partial map to a full map (missing keys false)', () => {
        const perms = workPermissionsSchema.parse({ canViewStudents: true });

        expect(perms.canViewStudents).toBe(true);
        expect(perms.canManageStudents).toBe(false);
        // Every known key is present after normalization.
        expect(Object.keys(perms).sort()).toEqual(
            [...WORK_PERMISSION_KEYS].sort(),
        );
    });

    it('drops unknown keys and defaults null to all-false', () => {
        const perms = workPermissionsSchema.parse({ canFly: true });
        expect(perms).toEqual(EMPTY_WORK_PERMISSIONS);

        expect(workPermissionsSchema.parse(null)).toEqual(
            EMPTY_WORK_PERMISSIONS,
        );
    });
});

describe('permission helpers', () => {
    const perms = workPermissionsSchema.parse({
        canViewStudents: true,
        canViewVehicles: true,
    });

    it('hasPermission checks a single key', () => {
        expect(hasPermission(perms, 'canViewStudents')).toBe(true);
        expect(hasPermission(perms, 'canManageStudents')).toBe(false);
    });

    it('hasAnyPermission / hasAllPermissions check groups', () => {
        expect(
            hasAnyPermission(perms, ['canManageStudents', 'canViewVehicles']),
        ).toBe(true);
        expect(
            hasAllPermissions(perms, ['canViewStudents', 'canViewVehicles']),
        ).toBe(true);
        expect(
            hasAllPermissions(perms, ['canViewStudents', 'canManageStudents']),
        ).toBe(false);
    });
});
