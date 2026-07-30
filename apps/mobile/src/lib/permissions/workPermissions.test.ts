import {
    EMPTY_WORK_PERMISSIONS,
    WORK_PERMISSION_KEYS,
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
