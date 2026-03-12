import z from 'zod';

export const workPermissionsSchema = z.object({
    canTeachLessons: z.boolean(),
    canViewStudents: z.boolean(),

    canViewStaff: z.boolean(),
    canManageStaff: z.boolean(),

    canViewFinances: z.boolean(),

    canEditSchoolSettings: z.boolean(),
});

export type WorkPermissions = z.infer<typeof workPermissionsSchema>;
