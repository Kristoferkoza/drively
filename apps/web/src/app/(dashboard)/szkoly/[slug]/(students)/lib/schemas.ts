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
    // DecimalField(decimal_places=2) on both sides, which DRF renders as a
    // string ("12.00"). z.int() rejected every payload with half an hour in it,
    // and it rejected the string outright (L26-HYG-07); mobile already coerces.
    practice: z.object({
        done: z.coerce.number().nonnegative(),
        required: z.coerce.number().positive(),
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

const studentWaitEstimateLevelSchema = z.enum([
    'ASSIGNED',
    'UNKNOWN',
    'SHORT',
    'MEDIUM',
    'LONG',
    'VERY_LONG',
]);

const studentWaitEstimateSchema = z.object({
    level: studentWaitEstimateLevelSchema,
    label: z.string(),
    description: z.string(),
    queuePosition: z.int().positive().nullable(),
    waitingStudentsCount: z.int().nonnegative(),
    instructorActiveStudentsCount: z.int().nonnegative().nullable(),
});

const waitingInstructorFormalitiesSchema = z.object({
    status: z.enum(['READY', 'MISSING_DOCUMENTS', 'NEEDS_CORRECTION']),
    label: z.string(),
    missingCount: z.int().nonnegative(),
    acceptedCount: z.int().nonnegative(),
    requiredCount: z.int().nonnegative(),
});

const waitingInstructorActiveProposalSchema = z.object({
    uuid: z.uuid(),
    proposedInstructorName: z.string(),
    reason: z.string(),
    reasonLabel: z.string(),
    expiresAt: dateTimeSchema,
    createdAt: dateTimeSchema,
});

export const schoolWaitingInstructorStudentSchema = z.object({
    uuid: z.uuid(),
    studentUuid: z.uuid(),
    fullName: z.string(),
    email: z.email(),
    phoneNumber: z.string(),
    category: z.string(),
    courseLabel: z.string(),
    status: z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE']),
    startedAt: dateSchema,
    lastLessonAt: dateTimeSchema.nullable(),
    nextLessonAt: dateTimeSchema.nullable(),
    preferredInstructorUuid: z.uuid().nullable(),
    preferredInstructorName: z.string(),
    waitingSince: dateSchema,
    waitingDays: z.int().nonnegative(),
    waitingForLabel: z.string(),
    waitEstimate: studentWaitEstimateSchema,
    formalities: waitingInstructorFormalitiesSchema,
    activeProposal: waitingInstructorActiveProposalSchema.nullable(),
    actionHint: z.string(),
});

export type SchoolWaitingInstructorStudent = z.infer<
    typeof schoolWaitingInstructorStudentSchema
>;

export const pendingInstructorProposalSchema = z.object({
    uuid: z.uuid(),
    enrollmentUuid: z.uuid(),
    studentUuid: z.uuid(),
    studentName: z.string(),
    studentPhone: z.string(),
    category: z.string(),
    courseLabel: z.string(),
    proposedInstructorName: z.string(),
    previousPreferredInstructorName: z.string(),
    previousAssignedInstructorName: z.string(),
    reason: z.string(),
    reasonLabel: z.string(),
    message: z.string(),
    createdByName: z.string(),
    createdAt: dateTimeSchema,
    expiresAt: dateTimeSchema,
    daysUntilExpires: z.int().nonnegative(),
});

export type PendingInstructorProposal = z.infer<
    typeof pendingInstructorProposalSchema
>;
