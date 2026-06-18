import { z } from 'zod';

import { dateSchema, dateTimeSchema } from '@/lib/schemas/transforms';

export const studentsCardStatsSchema = z.object({
    activeStudents: z.int(),
    newStudentsThisMonth: z.int(),
    unassignedActiveStudents: z.int(),
});

export type StudentsCardStats = z.infer<typeof studentsCardStatsSchema>;

export const instructorDashboardStudentSchema = z.object({
    uuid: z.uuid(),
    studentUuid: z.uuid(),
    fullName: z.string(),
    email: z.email(),
    phoneNumber: z.string(),
    category: z.string(),
    courseLabel: z.string(),
    startedAt: dateSchema,
    nextLessonAt: dateTimeSchema.nullable(),
    practice: z.object({
        done: z.int().nonnegative(),
        required: z.int().positive(),
    }),
});

export type InstructorDashboardStudent = z.infer<
    typeof instructorDashboardStudentSchema
>;

export const firstLessonPlanningStudentSchema = z.object({
    uuid: z.uuid(),
    studentUuid: z.uuid(),
    fullName: z.string(),
    phoneNumber: z.string(),
    category: z.string(),
    courseLabel: z.string(),
    startedAt: dateSchema,
    assignedInstructorUuid: z.uuid(),
    assignedInstructorName: z.string(),
    assignedInstructorAt: dateTimeSchema.nullable(),
    daysSinceInstructorAssigned: z.int().nonnegative(),
});

export type FirstLessonPlanningStudent = z.infer<
    typeof firstLessonPlanningStudentSchema
>;
