import z from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { paginatedSchema } from '@/lib/pagination';
import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
    timeSchema,
} from '@/lib/schemas/transforms';
import { drivingHourBalanceSchema } from '@/lib/school-services';

const drivingLessonSourceTypeSchema = z.enum([
    'course_enrollment',
    'driving_hour_balance',
]);

export const drivingLessonTopicSchema = z.enum([
    'GENERAL',
    'MANEUVERS',
    'PARKING',
    'CITY_TRAFFIC',
    'EXAM_ROUTES',
    'NIGHT_DRIVING',
    'INTERNAL_EXAM',
    'ADDITIONAL_PRACTICE',
    'OTHER',
]);

export type DrivingLessonTopic = z.infer<typeof drivingLessonTopicSchema>;

const workLessonStatusSchema = z.preprocess(
    (value: unknown) =>
        typeof value === 'string' ? value.toLowerCase() : value,
    z.enum([
        'proposed',
        'scheduled',
        'completed',
        'cancelled',
        'expired',
        'no_show',
    ]),
);

export type WorkLessonStatus = z.infer<typeof workLessonStatusSchema>;

export const drivingLessonSchema = z.object({
    uuid: z.uuid(),
    status: workLessonStatusSchema,

    date: dateSchema,
    startTime: timeSchema,
    endTime: timeSchema,

    studentName: z.string().min(1),
    studentEmail: z.email().optional(),
    studentPhone: z.string().default(''),
    instructorName: z.string().min(1),
    vehicleName: z.string().min(1),
    vehicleUnavailable: z.boolean().default(false),

    category: licenseCategoryCodeSchema,
    schoolUuid: z.uuid(),
    schoolName: z.string().min(1),
    sourceType: drivingLessonSourceTypeSchema.default('course_enrollment'),
    courseEnrollmentUuid: z.uuid().nullable().optional(),
    drivingHourBalanceUuid: z.uuid().nullable().optional(),
    serviceName: z.string().default(''),
    instructorUuid: z.uuid().nullable().optional(),
    vehicleUuid: z.uuid().nullable().optional(),
    practiceUnits: z.number().min(0).default(1),
    topic: drivingLessonTopicSchema,
    topicLabel: z.string().min(1),
    startLocation: z.string().default(''),
    startLocationNote: z.string().default(''),
    cancellationReason: z.string().default(''),
    completionNote: z.string().default(''),
    completedByName: z.string().default(''),
    completedAt: dateTimeSchema.nullable().optional(),
    noShowNote: z.string().default(''),
    noShowMarkedByName: z.string().default(''),
    noShowMarkedAt: dateTimeSchema.nullable().optional(),
    // Past and still scheduled: the lesson belongs on the "Do potwierdzenia" list.
    awaitingSettlement: z.boolean().default(false),
    // Completed with its card still unsigned: the lesson is on the "Do uzupełnienia" list.
    awaitingSignature: z.boolean().default(false),
    canComplete: z.boolean().default(false),
    canMarkNoShow: z.boolean().default(false),
    canReschedule: z.boolean().default(false),
    canCancel: z.boolean().default(false),
    requiresStudentConfirmation: z.boolean().default(false),
    confirmationDeadlineAt: dateTimeSchema.nullable().optional(),
    canAcceptProposal: z.boolean().default(false),
    canDeclineProposal: z.boolean().default(false),
});

export const drivingLessonsSchema = z.array(drivingLessonSchema);

const drivingLessonListResponseSchema = paginatedSchema(drivingLessonSchema);

export const rawDrivingLessonSchema = createRawSchema(drivingLessonSchema);
export const rawDrivingLessonListResponseSchema = createRawSchema(
    drivingLessonListResponseSchema,
);

const lessonSchedulingStudentOptionSchema = z.object({
    uuid: z.uuid(),
    name: z.string().min(1),
    email: z.email(),
    category: licenseCategoryCodeSchema,
    // The course start date, which is what tells one learner's several
    // enrolments in the same category apart in the scheduling dialog.
    startedAt: dateSchema,
    // 0 means no overdue instalment; amounts are always whole positive zloty.
    overdueInstallmentAmount: z.number().int().min(0),
    accountActivated: z.boolean(),
});

const lessonSchedulingInstructorOptionSchema = z.object({
    uuid: z.uuid(),
    name: z.string().min(1),
    email: z.email(),
    categories: z.array(licenseCategoryCodeSchema),
});

const lessonSchedulingVehicleOptionSchema = z.object({
    uuid: z.uuid(),
    name: z.string().min(1),
    category: licenseCategoryCodeSchema,
    // null means the school never tracked the date, not that it
    // is expired; the `*Expired` flags are the backend's own verdict on it.
    inspectionValidUntil: z.string().nullable(),
    inspectionExpired: z.boolean(),
    insuranceValidUntil: z.string().nullable(),
    insuranceExpired: z.boolean(),
});

const lessonSchedulingDrivingHourBalanceOptionSchema = drivingHourBalanceSchema
    .pick({
        uuid: true,
        serviceName: true,
        category: true,
        purchasedUnits: true,
        usedUnits: true,
        scheduledUnits: true,
        availableUnits: true,
        unitLabel: true,
    })
    .extend({
        studentName: z.string().min(1),
        studentEmail: z.email(),
    });

const lessonSchedulingOptionsSchema = z.object({
    students: z.array(lessonSchedulingStudentOptionSchema),
    drivingHourBalances: z
        .array(lessonSchedulingDrivingHourBalanceOptionSchema)
        .default([]),
    instructors: z.array(lessonSchedulingInstructorOptionSchema),
    vehicles: z.array(lessonSchedulingVehicleOptionSchema),
});

export const rawLessonSchedulingOptionsSchema = createRawSchema(
    lessonSchedulingOptionsSchema,
);

const lessonAvailableSlotSchema = z.object({
    startsAt: z.iso.datetime({ offset: true }),
    endsAt: z.iso.datetime({ offset: true }),
    startTime: timeSchema,
    endTime: timeSchema,
});

const lessonAvailableSlotDaySchema = z.object({
    date: z.iso.date(),
    weekday: z.number().int().min(0).max(6),
    slots: z.array(lessonAvailableSlotSchema),
    schoolClosed: z.boolean().default(false),
    closureNote: z.string().default(''),
    dailyLimitReached: z.boolean().default(false),
});

const lessonAvailableSlotsResponseSchema = z.object({
    instructorUuid: z.uuid(),
    vehicleUuid: z.uuid().nullable().default(null),
    enrollmentUuid: z.uuid().nullable().default(null),
    drivingHourBalanceUuid: z.uuid().nullable().default(null),
    dateFrom: z.iso.date(),
    dateTo: z.iso.date(),
    durationMinutes: z.number().int().min(30),
    stepMinutes: z.number().int().min(15),
    days: z.array(lessonAvailableSlotDaySchema),
});

export const rawLessonAvailableSlotsResponseSchema = createRawSchema(
    lessonAvailableSlotsResponseSchema,
);

export type DrivingLesson = z.infer<typeof drivingLessonSchema>;
export type DrivingLessonListResponse = z.infer<
    typeof drivingLessonListResponseSchema
>;
export type LessonSchedulingOptions = z.infer<
    typeof lessonSchedulingOptionsSchema
>;
export type LessonAvailableSlot = z.infer<typeof lessonAvailableSlotSchema>;
export type LessonAvailableSlotDay = z.infer<
    typeof lessonAvailableSlotDaySchema
>;
export type LessonAvailableSlotsResponse = z.infer<
    typeof lessonAvailableSlotsResponseSchema
>;
