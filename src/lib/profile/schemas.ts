import { z } from 'zod';

import { createRawSchema, dateSchema } from '@/lib/schemas/transforms';

export const userTypeSchema = z.enum([
    'student',
    'instructor',
    'school_manager',
    'admin',
]);
export const profileStatusSchema = z.enum(['inactive', 'active']);

export const baseProfileSchema = z.object({
    id: z.uuid(),
    firstName: z.string(),
    lastName: z.string(),
    email: z.email(),
    userType: userTypeSchema,
    profileStatus: profileStatusSchema,
    phoneNumber: z.string().nullable(),
    dateOfBirth: dateSchema,
});

export const studentProfileSchema = baseProfileSchema.extend({
    userType: z.literal('student'),
});

export const instructorProfileSchema = baseProfileSchema.extend({
    userType: z.literal('instructor'),
    // TODO: Change to schoolSchema
    school: z.string().nullable()
});

export const schoolManagerProfileSchema = baseProfileSchema.extend({
    userType: z.literal('school_manager'),
});

export const adminProfileSchema = baseProfileSchema.extend({
    userType: z.literal('admin'),
});

export const profileSchema = z.discriminatedUnion('userType', [
    studentProfileSchema,
    instructorProfileSchema,
    schoolManagerProfileSchema,
    adminProfileSchema,
]);

export const rawProfileSchema = createRawSchema(profileSchema);

export type BaseProfile = z.infer<typeof baseProfileSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type StudentProfile = z.infer<typeof studentProfileSchema>;
export type InstructorProfile = z.infer<typeof instructorProfileSchema>;
export type SchoolManagerProfile = z.infer<typeof schoolManagerProfileSchema>;
export type AdminProfile = z.infer<typeof adminProfileSchema>;
export type UserType = z.infer<typeof userTypeSchema>;
