import { z } from 'zod';

import { chatSenderRoleSchema } from '@/lib/chat/schemas';
import {
    addScheduledAtPartIssues,
    buildScheduledAt,
    optionalExamDateSchema,
    optionalExamTimeSchema,
} from '@/lib/course-exams/scheduled-at-parts';
import {
    courseExamSchema,
    courseExamTypeSchema,
} from '@/lib/course-exams/schemas';
import { instructorAssignmentProposalSchema } from '@/lib/instructor-assignment/schemas';
import { drivingLessonSchema } from '@/lib/lesson/schemas';
import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
} from '@/lib/schemas/transforms';
import { courseStatusSchema } from '@/lib/status/courses';
import { reviewStatusSchema } from '@/lib/status/reviews';

// The consent checkbox travels as a string flag, the way FormData carries it.
const acceptedFlagSchema = z.enum(['true', 'false']);

const coursePaymentStatusSchema = z.enum([
    'SUCCEEDED',
    'PARTIALLY_REFUNDED',
    'REFUNDED',
    'FAILED',
]);

export const myCourseInstructorProposalResponseSchema = z
    .object({
        courseUuid: z.uuid(),
        proposalUuid: z.uuid(),
        accepted: acceptedFlagSchema,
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

export const signMyCourseLessonCardSchema = z.object({
    courseUuid: z.uuid(),
    lessonUuid: z.uuid(),
});

// The card the learner signs, as §6 ust. 7 of the training regulation defines
// it. practiceUnits arrives as a decimal string from DRF, hence the coercion.
const myCourseLessonCardSchema = z.object({
    lessonUuid: z.uuid(),
    uuid: z.uuid(),
    lessonDate: dateSchema,
    startedAt: dateTimeSchema,
    endedAt: dateTimeSchema,
    durationMinutes: z.number().int().min(1),
    practiceUnits: z.coerce.number(),
    officialTopic: z.string().default(''),
    categorySnapshot: z.string().default(''),
    vehicleRegistrationSnapshot: z.string().default(''),
    instructorNameSnapshot: z.string().default(''),
    instructorSignedAt: dateTimeSchema.nullable(),
    studentSignedAt: dateTimeSchema.nullable(),
    studentSignatureMethod: z.string().default(''),
});

export const rawMyCourseLessonCardSchema = createRawSchema(
    myCourseLessonCardSchema,
);
export const rawMyCourseLessonCardsSchema = createRawSchema(
    z.array(myCourseLessonCardSchema),
);

export const myCourseLessonProposalResponseSchema = z
    .object({
        courseUuid: z.uuid(),
        lessonUuid: z.uuid(),
        accepted: acceptedFlagSchema,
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

const courseReviewSchema = z.object({
    uuid: z.uuid(),
    authorName: z.string(),
    authorAvatarUrl: z.string().nullable(),
    category: z.string(),
    categoryName: z.string(),
    rating: z.int().min(1).max(5),
    date: dateSchema,
    comment: z.string(),
    status: reviewStatusSchema,
    statusLabel: z.string(),
});

const progressPartSchema = z.object({
    done: z.number(),
    required: z.number(),
});

// `used` are hours permanently gone, `reserved` are scheduled or proposed ones.
// Both stay optional so an older backend sending only done and required still
// renders, falling back to `used=done` and `reserved=0`.
const practiceProgressSchema = progressPartSchema.extend({
    used: z.number().optional(),
    reserved: z.number().optional(),
});

const coursePaymentSchema = z.object({
    status: coursePaymentStatusSchema,
    amount: z.number(),
    refundedAmount: z.number().int().min(0),
    provider: z.string().min(1),
    providerReference: z.string().min(1),
    paidAt: dateTimeSchema.nullable(),
    refundedAt: dateTimeSchema.nullable(),
});

// What the school agreed with this learner and has recorded as received.
// `payment` above is a Drively checkout and is null for anybody a school entered
// itself. No note here: that column is the office writing to itself.
const courseInstallmentsSchema = z.object({
    installments: z.array(
        z.object({
            uuid: z.string(),
            amount: z.number(),
            dueOn: dateSchema,
            paidAt: dateTimeSchema.nullable(),
            isPaid: z.boolean(),
            isOverdue: z.boolean(),
        }),
    ),
    totalAmount: z.number(),
    paidAmount: z.number(),
    outstandingAmount: z.number(),
    overdueCount: z.number(),
    overdueAmount: z.number(),
});

export const recordMyCourseTheoryResultSchema = z.object({
    examUuid: z.uuid(),
    result: z.enum(['PASSED', 'FAILED']),
    expectedUpdatedAt: z.string().min(1),
});

export type RecordMyCourseTheoryResult = z.infer<
    typeof recordMyCourseTheoryResultSchema
>;

export const createMyCourseStateExamSchema = z
    .object({
        examType: courseExamTypeSchema,
        scheduledDate: optionalExamDateSchema,
        scheduledTime: optionalExamTimeSchema,
        resultNote: z.string().trim().max(1000).default(''),
    })
    .superRefine(addScheduledAtPartIssues)
    .transform(({ scheduledDate, scheduledTime, ...value }) => ({
        ...value,
        scheduledAt: buildScheduledAt(scheduledDate, scheduledTime),
    }));

const RATING_VALUES = ['1', '2', '3', '4', '5'];

export const createMyCourseReviewSchema = z.object({
    // A plain string input (not z.enum) so an unselected default ('') is a
    // valid form value to start from, not a type error - the star input
    // itself decides what "unselected" looks like.
    rating: z
        .string()
        .refine((value) => RATING_VALUES.includes(value), {
            error: 'Wybierz ocenę od 1 do 5.',
        })
        .transform(Number),
    comment: z.string().trim().max(2000).default(''),
});

const myCourseChatMessageSchema = z.object({
    uuid: z.uuid(),
    body: z.string(),
    senderName: z.string(),
    senderRole: chatSenderRoleSchema,
    isOwn: z.boolean(),
    createdAt: dateTimeSchema,
});

const myCourseChatPayloadSchema = z.object({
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

const myCourseSchema = z.object({
    uuid: z.uuid(),
    category: z.string().min(1),
    courseLabel: z.string().optional(),
    courseOfferUuid: z.uuid().nullable(),
    status: courseStatusSchema,

    // `status` alone cannot tell a finished course from an interrupted one, both
    // read INACTIVE; blank on a course that never closed.
    closedAt: dateTimeSchema.nullable(),
    closureReason: z.string(),
    closureReasonLabel: z.string(),
    closureNote: z.string(),
    // The learner is told only that and when; the paper copy is collected at the school.
    completionCertificateIssuedAt: dateTimeSchema.nullable(),
    // What else the school teaches; the backend fills it only for a graduate.
    schoolOfferCategories: z
        .array(z.object({ code: z.string(), name: z.string() }))
        .default([]),

    school: z.object({
        uuid: z.uuid(),
        name: z.string().min(1),
        city: z.string().min(1),
        phone: z.string().optional(),
        email: z.string().optional(),
        website: z.string().optional(),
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
    // True when `nextLesson` is SCHEDULED but its end already passed: still
    // relevant, not a future appointment.
    nextLessonAwaitingSchoolConfirmation: z.boolean().default(false),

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
    installments: courseInstallmentsSchema,
    exams: z.array(courseExamSchema).default([]),
    review: courseReviewSchema.nullable(),
    instructorAssignmentProposals: z
        .array(instructorAssignmentProposalSchema)
        .default([]),
    chatUnreadCount: z.number().int().min(0).optional(),
});

const myCoursesSchema = z.array(myCourseSchema);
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
export type MyCourseLessonCard = z.output<typeof myCourseLessonCardSchema>;
export type SignMyCourseLessonCard = z.output<
    typeof signMyCourseLessonCardSchema
>;
export type MyCourseLessonProposalResponse = z.output<
    typeof myCourseLessonProposalResponseSchema
>;
export type CourseStatus = z.output<typeof courseStatusSchema>;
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
export type MyCourseChatMessage = z.output<typeof myCourseChatMessageSchema>;
export type MyCourseChatPayload = z.output<typeof myCourseChatPayloadSchema>;
export type SendMyCourseChatMessage = z.output<
    typeof sendMyCourseChatMessageSchema
>;
