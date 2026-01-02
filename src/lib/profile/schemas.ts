import { z } from 'zod';

export const userTypeSchema = z.enum([
    'student',
    'instructor',
    'school',
    'admin',
]);

export const baseProfileSchema = z.object({
    id: z.uuid(),
    firstName: z.string(),
    lastName: z.string(),
    email: z.email(),
    userType: userTypeSchema,
});

export const studentProfileSchema = baseProfileSchema.extend({
    userType: z.literal('student'),
    phoneNumber: z.string().optional(),
    dateOfBirth: z.string(),
});

export const instructorProfileSchema = baseProfileSchema.extend({
    userType: z.literal('instructor'),
    phoneNumber: z.string(),
    employeeId: z.string(),
});

export const schoolProfileSchema = baseProfileSchema.extend({
    userType: z.literal('school'),
    schoolName: z.string(),
    address: z.string(),
    contactNumber: z.string(),
});

export const adminProfileSchema = baseProfileSchema.extend({
    userType: z.literal('admin'),
});

export const profileSchema = z.discriminatedUnion('userType', [
    studentProfileSchema,
    instructorProfileSchema,
    schoolProfileSchema,
    adminProfileSchema,
]);

export type BaseProfile = z.infer<typeof baseProfileSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type StudentProfile = z.infer<typeof studentProfileSchema>;
export type InstructorProfile = z.infer<typeof instructorProfileSchema>;
export type SchoolProfile = z.infer<typeof schoolProfileSchema>;
export type AdminProfile = z.infer<typeof adminProfileSchema>;
export type UserType = z.infer<typeof userTypeSchema>;
