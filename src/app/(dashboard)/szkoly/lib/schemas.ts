import { z } from 'zod';

export const workPermissionsSchema = z.object({
    canTeachLessons: z.boolean(), // Can conduct/lead lessons
    canViewStudents: z.boolean(), // Can view all students
    canViewStaff: z.boolean(), // Can view all staff members
    canApproveStaff: z.boolean(), // Can approve/onboard new staff
    canViewFinances: z.boolean(), // Can view payments & expenses
    canEditSchoolSettings: z.boolean(), // Can edit school settings incl. pricing & vehicles
});

export const schoolMembershipSchema = z.object({
    uuid: z.uuid(),
    schoolName: z.string(),
    city: z.string(),
    permissions: workPermissionsSchema,
});

export const schoolMembershipsSchema = z.array(schoolMembershipSchema);

export type WorkPermissions = z.infer<typeof workPermissionsSchema>;
export type SchoolMembership = z.infer<typeof schoolMembershipSchema>;
export type SchoolMemberships = z.infer<typeof schoolMembershipsSchema>;
