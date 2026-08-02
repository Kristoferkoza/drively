import z from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { courseExamSchema } from '@/lib/course-exams/schemas';
import { courseDocumentSchema } from '@/lib/course-readiness/schemas';
import { drivingLessonSchema } from '@/lib/lesson/schemas';
import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
    schoolSlugSchema,
} from '@/lib/schemas/transforms';

const courseProgressSectionSchema = z.object({
    done: z.number().min(0),
    required: z.number().min(0),
});

const courseProgressSchema = z.object({
    theory: courseProgressSectionSchema,
    firstAid: courseProgressSectionSchema,
    practice: courseProgressSectionSchema,
});

// ABAC-03: the amount is `null` for a subject without `finances:view`, the
// payment status stays because it is operational. See docs/development/data-sensitivity.md
const coursePaymentSchema = z.object({
    status: z.enum([
        'SUCCEEDED',
        'PARTIALLY_REFUNDED',
        'REFUNDED',
        'FAILED',
        'MISSING',
    ]),
    amount: z.number().int().min(0).nullable(),
    refundedAmount: z.number().int().min(0).nullable(),
    paidAt: dateTimeSchema.nullable(),
    refundedAt: dateTimeSchema.nullable(),
});

const studentInstructorPreferredSchema = z.object({
    uuid: z.uuid().nullable(),
    name: z.string(),
    selected: z.boolean(),
});

const studentInstructorSchema = z.object({
    uuid: z.uuid().nullable(),
    name: z.string(),
    phone: z.string().nullable(),
    assigned: z.boolean(),
    assignedAt: dateTimeSchema.nullable(),
    preferred: studentInstructorPreferredSchema,
    assignmentNote: z.string(),
});

const instructorAssignmentHistoryActionSchema = z.enum([
    'ASSIGNED',
    'CHANGED',
    'UNASSIGNED',
    'NOTE_UPDATED',
    'PROPOSAL_SENT',
    'PROPOSAL_CANCELLED',
    'PROPOSAL_ACCEPTED',
    'PROPOSAL_DECLINED',
    'PROPOSAL_EXPIRED',
]);

const studentInstructorAssignmentHistorySchema = z.object({
    uuid: z.uuid(),
    action: instructorAssignmentHistoryActionSchema,
    previousInstructorUuid: z.uuid().nullable(),
    previousInstructorName: z.string(),
    assignedInstructorUuid: z.uuid().nullable(),
    assignedInstructorName: z.string(),
    changedByName: z.string(),
    note: z.string(),
    createdAt: dateTimeSchema,
});

const instructorAssignmentProposalStatusSchema = z.enum([
    'PENDING',
    'ACCEPTED',
    'DECLINED',
    'EXPIRED',
    'CANCELLED',
]);

const instructorAssignmentProposalReasonSchema = z.enum([
    'LONG_WAIT',
    'VACATION',
    'NO_AVAILABILITY',
    'ORGANIZATION_CHANGE',
    'OTHER',
]);

const studentInstructorAssignmentProposalSchema = z.object({
    uuid: z.uuid(),
    status: instructorAssignmentProposalStatusSchema,
    reason: instructorAssignmentProposalReasonSchema,
    reasonLabel: z.string(),
    proposedInstructorUuid: z.uuid(),
    proposedInstructorName: z.string(),
    previousPreferredInstructorUuid: z.uuid().nullable(),
    previousPreferredInstructorName: z.string().nullable(),
    previousAssignedInstructorUuid: z.uuid().nullable(),
    previousAssignedInstructorName: z.string(),
    message: z.string(),
    responseNote: z.string(),
    expiresAt: dateTimeSchema,
    respondedAt: dateTimeSchema.nullable(),
    createdByName: z.string(),
    createdAt: dateTimeSchema,
    isActive: z.boolean(),
});

const studentInstructorOptionSchema = z.object({
    uuid: z.uuid(),
    fullName: z.string(),
    email: z.email(),
    phoneNumber: z.string(),
    categories: z.array(z.string()),
    activeStudentsCount: z.number().int().min(0),
});

const studentInstructorOptionsResponseSchema = z.object({
    current: studentInstructorSchema,
    options: z.array(studentInstructorOptionSchema),
});

export const studentInstructorAssignmentSchema = z.object({
    schoolSlug: schoolSlugSchema,
    courseUuid: z.uuid(),
    instructorUuid: z.uuid().or(z.literal('')).nullable(),
    note: z.string().max(255).optional(),
});

export const studentInstructorProposalSchema = z.object({
    schoolSlug: schoolSlugSchema,
    courseUuid: z.uuid(),
    instructorUuid: z.uuid(),
    reason: instructorAssignmentProposalReasonSchema,
    message: z.string().max(1200).optional(),
});

export const studentInstructorProposalCancelSchema = z.object({
    schoolSlug: schoolSlugSchema,
    courseUuid: z.uuid(),
    proposalUuid: z.uuid(),
    note: z.string().max(1200).optional(),
});

const studentRiskSeveritySchema = z.enum(['HIGH', 'MEDIUM', 'LOW']);

const studentRiskCategorySchema = z.enum([
    'INSTRUCTOR',
    'DOCUMENT',
    'PAYMENT',
    'LESSON',
    'EXAM',
]);

const studentRiskSchema = z.object({
    id: z.string(),
    code: z.string(),
    severity: studentRiskSeveritySchema,
    category: studentRiskCategorySchema,
    title: z.string(),
    description: z.string(),
    actionLabel: z.string(),
});

const studentTimelineCategorySchema = z.enum([
    'COURSE',
    'PAYMENT',
    'INSTRUCTOR',
    'DOCUMENT',
    'LESSON',
    'EXAM',
]);

const studentTimelineItemSchema = z.object({
    id: z.string(),
    type: z.string(),
    category: studentTimelineCategorySchema,
    title: z.string(),
    description: z.string(),
    actorName: z.string(),
    relatedObjectUuid: z.string(),
    occurredAt: dateTimeSchema,
});

const studentPaymentDetailSchema = z.object({
    uuid: z.uuid(),
    status: z.enum([
        'SUCCEEDED',
        'PARTIALLY_REFUNDED',
        'REFUNDED',
        'FAILED',
        'MISSING',
    ]),
    amount: z.number().int().min(0),
    refundedAmount: z.number().int().min(0),
    provider: z.string(),
    providerReference: z.string(),
    paidAt: dateTimeSchema.nullable(),
    refundedAt: dateTimeSchema.nullable(),
});

const studentLessonStatsSchema = z.object({
    scheduled: z.number().int().min(0),
    completed: z.number().int().min(0),
    cancelled: z.number().int().min(0),
    noShow: z.number().int().min(0).default(0),
});

const studentAdditionalHourBalanceSchema = z.object({
    uuid: z.uuid(),
    serviceName: z.string(),
    status: z.enum(['ACTIVE', 'USED_UP', 'CANCELLED']),
    purchasedUnits: z.number().min(0),
    usedUnits: z.number().min(0),
    scheduledUnits: z.number().min(0),
    availableUnits: z.number().min(0),
    unitLabel: z.string(),
});

const studentPracticeBalanceSchema = z.object({
    requiredUnits: z.number().min(0),
    completedUnits: z.number().min(0),
    scheduledUnits: z.number().min(0),
    cancelledUnits: z.number().min(0),
    noShowUnits: z.number().min(0),
    remainingUnits: z.number().min(0),
    remainingAfterScheduledUnits: z.number().min(0),
    lateCancellationLostUnits: z.number().min(0),
    completionPercent: z.number().int().min(0).max(100),
    additionalPurchasedUnits: z.number().min(0),
    additionalUsedUnits: z.number().min(0),
    additionalScheduledUnits: z.number().min(0),
    additionalAvailableUnits: z.number().min(0),
    additionalBalances: z.array(studentAdditionalHourBalanceSchema),
});

const schoolStudentSchema = z.object({
    uuid: z.uuid(),
    studentUuid: z.uuid(),
    firstName: z.string(),
    lastName: z.string(),
    fullName: z.string(),
    email: z.email(),
    phoneNumber: z.string(),
    category: licenseCategoryCodeSchema,
    courseLabel: z.string(),
    status: z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE']),
    startedAt: dateSchema,
    lastLessonAt: dateTimeSchema.nullable(),
    nextLessonAt: dateTimeSchema.nullable(),
    instructor: studentInstructorSchema,
    totalPrice: z.number().int().min(0).nullable(),
    progress: courseProgressSchema,
    payment: coursePaymentSchema,
    lessons: studentLessonStatsSchema,
});

const schoolStudentsResponseSchema = z.object({
    items: z.array(schoolStudentSchema),
    totalCount: z.number().int().min(0),
    // Counted by the backend over the whole filtered set. They used to be
    // counted here from the page on screen, so a roster of ninety read the
    // ten rows it happened to show (L26-HYG-16).
    activeCount: z.number().int().min(0),
    withoutInstructorCount: z.number().int().min(0),
    unpaidCount: z.number().int().min(0),
});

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
    queuePosition: z.number().int().min(1).nullable(),
    waitingStudentsCount: z.number().int().min(0),
    instructorActiveStudentsCount: z.number().int().min(0).nullable(),
});

const waitingInstructorFormalitiesSchema = z.object({
    status: z.enum(['READY', 'MISSING_DOCUMENTS', 'NEEDS_CORRECTION']),
    label: z.string(),
    missingCount: z.number().int().min(0),
    acceptedCount: z.number().int().min(0),
    requiredCount: z.number().int().min(0),
});

const waitingInstructorActiveProposalSchema = z.object({
    uuid: z.uuid(),
    proposedInstructorName: z.string(),
    reason: instructorAssignmentProposalReasonSchema,
    reasonLabel: z.string(),
    expiresAt: dateTimeSchema,
    createdAt: dateTimeSchema,
});

const schoolWaitingInstructorStudentSchema = schoolStudentSchema.extend({
    preferredInstructorUuid: z.uuid().nullable(),
    waitingSince: dateSchema,
    waitingDays: z.number().int().min(0),
    waitEstimate: studentWaitEstimateSchema,
    preferredInstructorName: z.string(),
    waitingForLabel: z.string(),
    formalities: waitingInstructorFormalitiesSchema,
    activeProposal: waitingInstructorActiveProposalSchema.nullable(),
    actionHint: z.string(),
});

const schoolPreferredInstructorQueueInstructorSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    categories: z.array(z.string()),
    isActive: z.boolean(),
});

const schoolWaitingInstructorStudentsResponseSchema = z.object({
    items: z.array(schoolWaitingInstructorStudentSchema),
    totalCount: z.number().int().min(0),
    withPreferenceCount: z.number().int().min(0),
    withActiveProposalCount: z.number().int().min(0),
    longWaitCount: z.number().int().min(0),
});

const schoolPreferredInstructorQueueResponseSchema = z.object({
    instructor: schoolPreferredInstructorQueueInstructorSchema,
    items: z.array(schoolWaitingInstructorStudentSchema),
    totalCount: z.number().int().min(0),
    withPreferenceCount: z.number().int().min(0),
    withActiveProposalCount: z.number().int().min(0),
    longWaitCount: z.number().int().min(0),
});

const schoolStudentDetailSchema = schoolStudentSchema.extend({
    documents: z.array(courseDocumentSchema),
    payments: z.array(studentPaymentDetailSchema),
    recentLessons: z.array(drivingLessonSchema),
    exams: z.array(courseExamSchema),
    schoolNotes: z.string(),
    instructorAssignmentHistory: z.array(
        studentInstructorAssignmentHistorySchema,
    ),
    instructorAssignmentProposals: z.array(
        studentInstructorAssignmentProposalSchema,
    ),
    risks: z.array(studentRiskSchema),
    timeline: z.array(studentTimelineItemSchema),
    waitEstimate: studentWaitEstimateSchema,
    practiceBalance: studentPracticeBalanceSchema,
});

export const rawSchoolStudentsResponseSchema = createRawSchema(
    schoolStudentsResponseSchema,
);
export const rawSchoolStudentDetailSchema = createRawSchema(
    schoolStudentDetailSchema,
);
export const rawSchoolWaitingInstructorStudentsResponseSchema = createRawSchema(
    schoolWaitingInstructorStudentsResponseSchema,
);
export const rawSchoolPreferredInstructorQueueResponseSchema = createRawSchema(
    schoolPreferredInstructorQueueResponseSchema,
);

export type SchoolStudent = z.infer<typeof schoolStudentSchema>;
export type SchoolStudentsResponse = z.infer<
    typeof schoolStudentsResponseSchema
>;
export type SchoolStudentDetail = z.infer<typeof schoolStudentDetailSchema>;
export type SchoolWaitingInstructorStudent = z.infer<
    typeof schoolWaitingInstructorStudentSchema
>;
export type SchoolWaitingInstructorStudentsResponse = z.infer<
    typeof schoolWaitingInstructorStudentsResponseSchema
>;
export type SchoolPreferredInstructorQueueResponse = z.infer<
    typeof schoolPreferredInstructorQueueResponseSchema
>;
export type CourseProgressSection = z.infer<typeof courseProgressSectionSchema>;

export const rawStudentInstructorOptionsResponseSchema = createRawSchema(
    studentInstructorOptionsResponseSchema,
);

export type StudentRisk = z.infer<typeof studentRiskSchema>;
export type StudentTimelineItem = z.infer<typeof studentTimelineItemSchema>;
export type StudentWaitEstimate = z.infer<typeof studentWaitEstimateSchema>;
export type StudentPracticeBalance = z.infer<
    typeof studentPracticeBalanceSchema
>;
export type StudentInstructorOption = z.infer<
    typeof studentInstructorOptionSchema
>;
export type StudentInstructorAssignmentHistory = z.infer<
    typeof studentInstructorAssignmentHistorySchema
>;
export type StudentInstructorAssignmentProposal = z.infer<
    typeof studentInstructorAssignmentProposalSchema
>;
export type InstructorAssignmentProposalReason = z.infer<
    typeof instructorAssignmentProposalReasonSchema
>;
export type StudentInstructorOptionsResponse = z.infer<
    typeof studentInstructorOptionsResponseSchema
>;
export type StudentInstructorAssignmentInput = z.infer<
    typeof studentInstructorAssignmentSchema
>;
export type StudentInstructorProposalInput = z.infer<
    typeof studentInstructorProposalSchema
>;
export type StudentInstructorProposalCancelInput = z.infer<
    typeof studentInstructorProposalCancelSchema
>;
