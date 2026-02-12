import z from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { dateTimeSchema } from '@/lib/schemas/transforms';

export const courseStatusSchema = z.enum([
    'ACTIVE',
    'PAUSED',
    'COMPLETED',
    'CANCELLED',
]);

export const schoolPermissionSchema = z.enum([
    'TEACH', // prowadzenie zajęć
    'SCHEDULE', // dostęp do grafiku (planowanie)
    'MANAGE_STUDENTS', // zarządzanie kursantami
    'VIEW_FINANCES', // wgląd w finanse/rozliczenia
    'ADMIN', // administracja szkołą (ustawienia/konfiguracje)
]);

export const schoolSchema = z.object({
    uuid: z.uuid(),
    name: z.string().min(1),
    address: z.string().min(1),
    city: z.string().min(1),
    phone: z.string().optional(),
});

export const instructorSchema = z.object({
    uuid: z.uuid(),
    fullName: z.string().min(1),
    phone: z.string().optional(),
});

export const studentCourseSchema = z.object({
    uuid: z.uuid(),
    category: licenseCategoryCodeSchema,
    status: courseStatusSchema,

    startedAt: dateTimeSchema,

    school: schoolSchema,
    leadInstructor: instructorSchema.nullable(),

    theoryHoursCompleted: z.number().min(0),
    firstAidHoursCompleted: z.number().min(0).optional(),
    practiceHoursCompleted: z.number().min(0),

    lastLessonAt: dateTimeSchema.nullable(),
    nextLessonAt: dateTimeSchema.nullable(),
});

export const instructorAffiliationSchema = z.object({
    uuid: z.uuid(),
    school: schoolSchema,
    categories: z.array(licenseCategoryCodeSchema).min(1),
    permissions: z.array(schoolPermissionSchema),
    activeStudentsCount: z.number().min(0).optional(),
    nextLessonAt: dateTimeSchema.nullable().optional(),
});

export const userConnectionsSchema = z.object({
    studentCourses: z.array(studentCourseSchema),
    instructorAffiliations: z.array(instructorAffiliationSchema),
});

export type UserConnections = z.output<typeof userConnectionsSchema>;
export type SchoolPermission = z.output<typeof schoolPermissionSchema>;
export type StudentCourse = z.output<typeof studentCourseSchema>;
export type InstructorAffiliation = z.output<
    typeof instructorAffiliationSchema
>;
