import { z } from 'zod';

import {
    addScheduledAtPartIssues,
    buildScheduledAt,
    optionalExamDateSchema,
    optionalExamTimeSchema,
} from '@/lib/course-exams/scheduledAtParts';
import { courseExamSchema } from '@/lib/course-exams/schemas';
import { drivingLessonSchema } from '@/lib/lesson/schemas';
import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
} from '@/lib/schemas/transforms';

export const courseStatusSchema = z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE']);
export const coursePaymentStatusSchema = z.enum([
    'SUCCEEDED',
    'PARTIALLY_REFUNDED',
    'REFUNDED',
    'FAILED',
]);
export const courseReviewStatusSchema = z.enum(['PENDING', 'PUBLIC', 'HIDDEN']);

export const instructorAssignmentProposalStatusSchema = z.enum([
    'PENDING',
    'ACCEPTED',
    'DECLINED',
    'EXPIRED',
    'CANCELLED',
]);

export const instructorAssignmentProposalReasonSchema = z.enum([
    'LONG_WAIT',
    'VACATION',
    'NO_AVAILABILITY',
    'ORGANIZATION_CHANGE',
    'OTHER',
]);

export const instructorAssignmentProposalSchema = z.object({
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

export const myCourseInstructorProposalResponseSchema = z
    .object({
        courseUuid: z.uuid(),
        proposalUuid: z.uuid(),
        accepted: z.enum(['true', 'false']),
    })
    .transform(({ accepted, ...value }) => ({
        ...value,
        accepted: accepted === 'true',
    }));

export const reserveMyCourseLessonSchema = z.object({
    courseUuid: z.uuid(),
    bookableSlotUuid: z.uuid(),
});

export const cancelMyCourseLessonSchema = z.object({
    courseUuid: z.uuid(),
    lessonUuid: z.uuid(),
    reason: z.string().trim().max(255),
});

export const rescheduleMyCourseLessonSchema = z.object({
    courseUuid: z.uuid(),
    lessonUuid: z.uuid(),
    bookableSlotUuid: z.uuid(),
});

export const myCourseLessonProposalResponseSchema = z
    .object({
        courseUuid: z.uuid(),
        lessonUuid: z.uuid(),
        accepted: z.enum(['true', 'false']),
    })
    .transform(({ accepted, ...value }) => ({
        ...value,
        accepted: accepted === 'true',
    }));

const selectedCourseServiceAddonSchema = z.object({
    uuid: z.string().min(1),
    sourceType: z.literal('school_service').optional(),
    name: z.string().min(1),
    serviceType: z.string().min(1).optional(),
    fulfillmentType: z.string().min(1).optional(),
    quantity: z.number().int().positive(),
    unitLabel: z.string().default('szt.'),
    unitPrice: z.number().int().nonnegative(),
    totalPrice: z.number().int().nonnegative(),
    purchaseContext: z.string().min(1).optional(),
});

export const courseReviewSchema = z.object({
    uuid: z.uuid(),
    authorName: z.string(),
    authorAvatarUrl: z.string().nullable(),
    category: z.string(),
    categoryName: z.string(),
    rating: z.int().min(1).max(5),
    date: dateSchema,
    comment: z.string(),
    status: courseReviewStatusSchema,
    statusLabel: z.string(),
});

export const progressPartSchema = z.object({
    done: z.number(),
    required: z.number(),
});

/**
 * Practice progress carries extra hour accounting on top of done/required.
 *
 * `used` are hours that are permanently gone (completed + no-show + forfeited
 * late cancellations), `reserved` are scheduled or proposed future hours. The
 * course card renders them as `used / used+reserved / required`.
 *
 * Both stay optional so an older backend that only returns done/required keeps
 * the whole course page renderable; the practice row falls back to `used=done`
 * and `reserved=0` until the richer fields are available.
 */
export const practiceProgressSchema = progressPartSchema.extend({
    used: z.number().optional(),
    reserved: z.number().optional(),
});

export const coursePaymentSchema = z.object({
    status: coursePaymentStatusSchema,
    amount: z.number(),
    refundedAmount: z.number().int().min(0),
    provider: z.string().min(1),
    providerReference: z.string().min(1),
    paidAt: dateTimeSchema.nullable(),
    refundedAt: dateTimeSchema.nullable(),
});

export const createMyCourseStateExamSchema = z
    .object({
        examType: z.enum(['THEORY', 'PRACTICAL']),
        scheduledDate: optionalExamDateSchema,
        scheduledTime: optionalExamTimeSchema,
        resultNote: z.string().trim().max(1000).default(''),
    })
    .superRefine(addScheduledAtPartIssues)
    .transform(({ scheduledDate, scheduledTime, ...value }) => ({
        ...value,
        scheduledAt: buildScheduledAt(scheduledDate, scheduledTime),
    }));

export const createMyCourseReviewSchema = z.object({
    rating: z
        .enum(['1', '2', '3', '4', '5'], {
            error: 'Wybierz ocenę od 1 do 5.',
        })
        .transform(Number),
    comment: z.string().trim().max(2000).default(''),
});

export const myCourseChatSenderRoleSchema = z.enum(['student', 'staff']);

export const myCourseChatMessageSchema = z.object({
    uuid: z.uuid(),
    body: z.string(),
    senderName: z.string(),
    senderRole: myCourseChatSenderRoleSchema,
    isOwn: z.boolean(),
    createdAt: dateTimeSchema,
});

export const myCourseChatPayloadSchema = z.object({
    messages: z.array(myCourseChatMessageSchema),
    unreadCount: z.number().int().min(0),
    canSend: z.boolean(),
    courseLabel: z.string(),
    category: z.string(),
    schoolName: z.string(),
    studentName: z.string(),
});

export const rawMyCourseChatMessageSchema = createRawSchema(
    myCourseChatMessageSchema,
);
export const rawMyCourseChatPayloadSchema = createRawSchema(
    myCourseChatPayloadSchema,
);

export const sendMyCourseChatMessageSchema = z.object({
    courseUuid: z.uuid(),
    body: z
        .string()
        .trim()
        .min(1, 'Wiadomość nie może być pusta.')
        .max(2000, 'Wiadomość może mieć najwyżej 2000 znaków.'),
});

export const myCourseSchema = z.object({
    uuid: z.uuid(),
    category: z.string().min(1),
    courseLabel: z.string().optional(),
    courseOfferUuid: z.uuid().nullable(),
    status: courseStatusSchema,

    school: z.object({
        uuid: z.uuid(),
        name: z.string().min(1),
        city: z.string().min(1),
        phone: z.string().optional(),
        email: z.string().optional(),
    }),

    instructor: z.object({
        uuid: z.uuid().nullable().optional(),
        name: z.string().min(1),
        phone: z.string().min(1).nullable().optional(),
        assigned: z.boolean().default(false),
        assignedAt: dateTimeSchema.nullable().optional(),
        preferred: z
            .object({
                uuid: z.uuid().nullable().optional(),
                name: z.string().default(''),
                selected: z.boolean().default(false),
            })
            .default({ uuid: null, name: '', selected: false }),
        assignmentNote: z.string().default(''),
    }),

    startedAt: dateSchema,
    lastLessonAt: dateTimeSchema.nullable(),
    nextLessonAt: dateTimeSchema.nullable(),
    nextLesson: drivingLessonSchema.nullable(),

    selectedServiceAddons: z
        .array(selectedCourseServiceAddonSchema)
        .default([]),
    totalPrice: z.number(),

    progress: z.object({
        theory: progressPartSchema,
        firstAid: progressPartSchema,
        practice: practiceProgressSchema,
    }),

    payment: coursePaymentSchema.nullable(),
    exams: z.array(courseExamSchema).default([]),
    review: courseReviewSchema.nullable(),
    instructorAssignmentProposals: z
        .array(instructorAssignmentProposalSchema)
        .default([]),
    chatUnreadCount: z.number().int().min(0).optional(),
});

export const myCoursesSchema = z.array(myCourseSchema);
export const rawMyCoursesSchema = createRawSchema(myCoursesSchema);
export const rawMyCourseSchema = createRawSchema(myCourseSchema);
export const rawCourseReviewSchema = createRawSchema(courseReviewSchema);

export type CreateMyCourseStateExam = z.output<
    typeof createMyCourseStateExamSchema
>;
export type CreateMyCourseReview = z.output<typeof createMyCourseReviewSchema>;
export type ReserveMyCourseLesson = z.output<
    typeof reserveMyCourseLessonSchema
>;
export type CancelMyCourseLesson = z.output<typeof cancelMyCourseLessonSchema>;
export type RescheduleMyCourseLesson = z.output<
    typeof rescheduleMyCourseLessonSchema
>;
export type MyCourseLessonProposalResponse = z.output<
    typeof myCourseLessonProposalResponseSchema
>;
export type CourseStatus = z.output<typeof courseStatusSchema>;
export type CoursePaymentStatus = z.output<typeof coursePaymentStatusSchema>;
export type CourseReviewStatus = z.output<typeof courseReviewStatusSchema>;
export type InstructorAssignmentProposalStatus = z.output<
    typeof instructorAssignmentProposalStatusSchema
>;
export type InstructorAssignmentProposal = z.output<
    typeof instructorAssignmentProposalSchema
>;
export type MyCourseInstructorProposalResponse = z.output<
    typeof myCourseInstructorProposalResponseSchema
>;
export type CourseReview = z.output<typeof courseReviewSchema>;
export type MyCourse = z.output<typeof myCourseSchema>;
export type ProgressPart = z.output<typeof progressPartSchema>;
export type PracticeProgress = z.output<typeof practiceProgressSchema>;
export type MyCourseChatSenderRole = z.output<
    typeof myCourseChatSenderRoleSchema
>;
export type MyCourseChatMessage = z.output<typeof myCourseChatMessageSchema>;
export type MyCourseChatPayload = z.output<typeof myCourseChatPayloadSchema>;
export type SendMyCourseChatMessage = z.output<
    typeof sendMyCourseChatMessageSchema
>;
