import { z } from 'zod';

import { studentWaitEstimateSchema } from '@/lib/instructor-assignment/schemas';
import { dateSchema, dateTimeSchema } from '@/lib/schemas/transforms';
import { courseStatusSchema } from '@/lib/status/courses';
import { formalitiesStatusSchema } from '@/lib/status/readiness';

export const studentsCardStatsSchema = z.object({
    activeStudents: z.int(),
    newStudentsThisMonth: z.int(),
    unassignedActiveStudents: z.int(),
});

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
    // and it rejected the string outright; mobile already coerces.
    practice: z.object({
        done: z.coerce.number().nonnegative(),
        required: z.coerce.number().positive(),
    }),
});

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
    dueAt: dateTimeSchema.nullable(),
});

export type FirstLessonPlanningStudent = z.infer<
    typeof firstLessonPlanningStudentSchema
>;

const waitingInstructorFormalitiesSchema = z.object({
    status: formalitiesStatusSchema,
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
    status: courseStatusSchema,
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
