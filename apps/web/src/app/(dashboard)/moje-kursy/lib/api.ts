import 'server-only';

import { cache } from 'react';

import {
    rawCourseExamSchema,
    type CourseExam,
    type CourseExamStatus,
} from '@/lib/course-exams/schemas';
import {
    rawCourseReadinessSchema,
    type CourseReadiness,
} from '@/lib/course-readiness/schemas';
import {
    rawDrivingLessonSchema,
    type DrivingLesson,
} from '@/lib/lesson/schemas';
import {
    rawDrivingHourBalancesSchema,
    type DrivingHourBalance,
} from '@/lib/school-services';
import { api, query, queryRequired, type QueryParams } from '@/server';
import { myCoursesApiPaths } from '@/server/api-paths/my-courses';
import { readMutation, type MutationResult } from '@/server/read-mutation';

import {
    rawStudentCalendarRangeSchema,
    type StudentCalendarRange,
} from '../calendar/student-calendar-schemas';
import {
    rawCourseReviewSchema,
    rawMyCourseChatMessageSchema,
    rawMyCourseChatPayloadSchema,
    rawMyCourseLessonCardSchema,
    rawMyCourseLessonCardsSchema,
    rawMyCourseSchema,
    rawMyCoursesSchema,
    type CancelMyCourseLesson,
    type CourseReview,
    type CreateMyCourseStateExam,
    type MyCourse,
    type MyCourseChatMessage,
    type MyCourseChatPayload,
    type MyCourseInstructorProposalResponse,
    type MyCourseLessonCard,
    type MyCourseLessonProposalResponse,
    type RecordMyCourseTheoryResult,
    type RescheduleMyCourseLesson,
    type ReserveMyCourseLesson,
    type SendMyCourseChatMessage,
    type SignMyCourseLessonCard,
} from './schemas';
import type { MyServiceOrderParams } from './service-order-params';
import {
    rawMyServiceOrdersResponseSchema,
    type MyServiceOrdersResponse,
} from './service-orders';

const buildMyServiceOrderParams = ({
    search,
    status,
    fulfillmentStatus,
    serviceType,
    fulfillmentType,
    limit,
    offset,
}: MyServiceOrderParams): QueryParams => ({
    q: search,
    status,
    fulfillmentStatus,
    serviceType,
    fulfillmentType,
    limit,
    offset,
});

export const getMyServiceOrders = async (
    params: MyServiceOrderParams = {},
): Promise<MyServiceOrdersResponse> => {
    return query(
        myCoursesApiPaths.serviceOrders.format(),
        rawMyServiceOrdersResponseSchema,
        {
            params: buildMyServiceOrderParams(params),
            fallback: { orders: [], ordersTotalCount: 0 },
            fallbackStatuses: [403, 404],
        },
    );
};

export const getMyDrivingHourBalances = async (): Promise<
    DrivingHourBalance[]
> => {
    return query(
        myCoursesApiPaths.drivingHourBalances.format(),
        rawDrivingHourBalancesSchema,
        {
            fallback: [],
            fallbackStatuses: [403, 404],
        },
    );
};

export const getMyCourses = async (): Promise<MyCourse[]> => {
    return query(myCoursesApiPaths.list.format(), rawMyCoursesSchema, {
        fallback: [],
        fallbackStatuses: [403, 404],
    });
};

export const getMyCourse = cache(
    async (uuid: string): Promise<MyCourse | null> =>
        query(
            myCoursesApiPaths.detail.format({ courseUuid: uuid }),
            rawMyCourseSchema,
            { nullableStatuses: [403, 404] },
        ),
);

type MyCourseCalendarRangeParams = {
    dateFrom: string;
    dateTo: string;
};

export const getMyCourseCalendarRange = async (
    uuid: string,
    params: MyCourseCalendarRangeParams,
): Promise<StudentCalendarRange | null> => {
    return query(
        myCoursesApiPaths.calendarRange.format({ courseUuid: uuid }),
        rawStudentCalendarRangeSchema,
        {
            params,
            nullableStatuses: [400, 403, 404],
        },
    );
};

export interface MyCourseLessonReservationMutationResult {
    lesson: DrivingLesson | null;
    errorMessage?: string;
}

const LESSON_RESERVATION_ERROR_MESSAGE = 'Nie udało się zarezerwować jazdy.';
const LESSON_PROPOSAL_RESPONSE_ERROR_MESSAGE =
    'Nie udało się zapisać odpowiedzi na propozycję jazdy.';

export const reserveMyCourseLesson = async (
    input: ReserveMyCourseLesson,
): Promise<MyCourseLessonReservationMutationResult> => {
    const response = await api.post(
        myCoursesApiPaths.lessonReservations.format({
            courseUuid: input.courseUuid,
        }),
        {
            bookableSlotUuid: input.bookableSlotUuid,
        },
    );

    return readMutation(response, {
        key: 'lesson',
        parse: (raw) => rawDrivingLessonSchema.parse(raw),
        fallbackMessage: LESSON_RESERVATION_ERROR_MESSAGE,
        failureCode: 'MY_COURSE_LESSON_RESERVATION_FAILED',
    });
};

export const respondToMyCourseLessonProposal = async (
    input: MyCourseLessonProposalResponse,
): Promise<MyCourseLessonReservationMutationResult> => {
    const response = await api.patch(
        myCoursesApiPaths.lessonProposalResponse.format({
            courseUuid: input.courseUuid,
            lessonUuid: input.lessonUuid,
        }),
        { accepted: input.accepted },
    );

    return readMutation(response, {
        key: 'lesson',
        parse: (raw) => rawDrivingLessonSchema.parse(raw),
        fallbackMessage: LESSON_PROPOSAL_RESPONSE_ERROR_MESSAGE,
        failureCode: 'MY_COURSE_LESSON_PROPOSAL_RESPONSE_FAILED',
    });
};

const LESSON_CARD_SIGN_ERROR_MESSAGE = 'Nie udało się podpisać karty jazdy.';
const LESSON_CANCEL_ERROR_MESSAGE = 'Nie udało się odwołać jazdy.';
const LESSON_RESCHEDULE_ERROR_MESSAGE = 'Nie udało się przełożyć jazdy.';

export const getMyCourseLessonCards = async (
    courseUuid: string,
): Promise<MyCourseLessonCard[]> => {
    return query(
        myCoursesApiPaths.lessonCards.format({ courseUuid }),
        rawMyCourseLessonCardsSchema,
        {
            fallback: [],
            fallbackStatuses: [403, 404],
        },
    );
};

export const signMyCourseLessonCard = async (
    input: SignMyCourseLessonCard,
): Promise<MutationResult<'card', MyCourseLessonCard>> => {
    const response = await api.post(
        myCoursesApiPaths.lessonSignature.format({
            courseUuid: input.courseUuid,
            lessonUuid: input.lessonUuid,
        }),
        {},
    );

    return readMutation(response, {
        key: 'card',
        parse: (raw) => rawMyCourseLessonCardSchema.parse(raw),
        fallbackMessage: LESSON_CARD_SIGN_ERROR_MESSAGE,
        failureCode: 'MY_COURSE_LESSON_CARD_SIGN_FAILED',
    });
};

export const cancelMyCourseLesson = async (
    input: CancelMyCourseLesson,
): Promise<MyCourseLessonReservationMutationResult> => {
    const response = await api.post(
        myCoursesApiPaths.lessonCancel.format({
            courseUuid: input.courseUuid,
            lessonUuid: input.lessonUuid,
        }),
        { reason: input.reason },
    );

    return readMutation(response, {
        key: 'lesson',
        parse: (raw) => rawDrivingLessonSchema.parse(raw),
        fallbackMessage: LESSON_CANCEL_ERROR_MESSAGE,
        failureCode: 'MY_COURSE_LESSON_CANCEL_FAILED',
    });
};

export const rescheduleMyCourseLesson = async (
    input: RescheduleMyCourseLesson,
): Promise<MyCourseLessonReservationMutationResult> => {
    const response = await api.post(
        myCoursesApiPaths.lessonReschedule.format({
            courseUuid: input.courseUuid,
            lessonUuid: input.lessonUuid,
        }),
        { bookableSlotUuid: input.bookableSlotUuid },
    );

    return readMutation(response, {
        key: 'lesson',
        parse: (raw) => rawDrivingLessonSchema.parse(raw),
        fallbackMessage: LESSON_RESCHEDULE_ERROR_MESSAGE,
        failureCode: 'MY_COURSE_LESSON_RESCHEDULE_FAILED',
    });
};

export interface MyCourseInstructorProposalMutationResult {
    course: MyCourse | null;
    errorMessage?: string;
}

const INSTRUCTOR_PROPOSAL_RESPONSE_ERROR_MESSAGE =
    'Nie udało się zapisać odpowiedzi na propozycję instruktora.';

export const respondToMyCourseInstructorProposal = async (
    input: MyCourseInstructorProposalResponse,
): Promise<MyCourseInstructorProposalMutationResult> => {
    const response = await api.patch(
        myCoursesApiPaths.instructorProposalResponse.format({
            courseUuid: input.courseUuid,
            proposalUuid: input.proposalUuid,
        }),
        { accepted: input.accepted },
    );

    return readMutation(response, {
        key: 'course',
        parse: (raw) => rawMyCourseSchema.parse(raw),
        fallbackMessage: INSTRUCTOR_PROPOSAL_RESPONSE_ERROR_MESSAGE,
        failureCode: 'MY_COURSE_INSTRUCTOR_PROPOSAL_RESPONSE_FAILED',
    });
};

export const getMyCourseReadiness = cache(
    async (uuid: string): Promise<CourseReadiness | null> =>
        query(
            myCoursesApiPaths.readiness.format({ courseUuid: uuid }),
            rawCourseReadinessSchema,
            { nullableStatuses: [403, 404] },
        ),
);

const STATE_EXAM_CREATE_ERROR_MESSAGE = 'Nie udało się zapisać egzaminu.';

type MyCourseStateExamWriteInput = CreateMyCourseStateExam & {
    examKind: 'STATE';
    status: CourseExamStatus;
};

export const createMyCourseStateExam = async (
    uuid: string,
    input: MyCourseStateExamWriteInput,
): Promise<{ exam: CourseExam | null; errorMessage?: string }> => {
    // The student sets only the term here; a theory result goes through
    // recordMyCourseTheoryResult, so those keys are omitted rather than sent as null.
    const payload: Record<string, unknown> = {
        examKind: input.examKind,
        examType: input.examType,
        status: input.status,
        scheduledAt: input.scheduledAt || null,
        resultNote: input.resultNote ?? '',
    };
    const response = await api.post(
        myCoursesApiPaths.exams.format({ courseUuid: uuid }),
        payload,
    );
    return readMutation(response, {
        key: 'exam',
        parse: (raw) => rawCourseExamSchema.parse(raw),
        fallbackMessage: STATE_EXAM_CREATE_ERROR_MESSAGE,
        failureCode: 'MY_COURSE_EXAM_CREATE_FAILED',
    });
};

// The learner may enter a WORD theory result; the practical one counts towards
// the school's pass rate, so the backend takes it from the administrator only.
export const recordMyCourseTheoryResult = async (
    courseUuid: string,
    input: RecordMyCourseTheoryResult,
): Promise<{ exam: CourseExam | null; errorMessage?: string }> => {
    const response = await api.patch(
        myCoursesApiPaths.exam.format({ courseUuid, examUuid: input.examUuid }),
        {
            examType: 'THEORY',
            status: input.result,
            expectedUpdatedAt: input.expectedUpdatedAt,
        },
    );
    return readMutation(response, {
        key: 'exam',
        parse: (raw) => rawCourseExamSchema.parse(raw),
        fallbackMessage: 'Nie udało się zapisać wyniku egzaminu.',
        failureCode: 'MY_COURSE_EXAM_RESULT_FAILED',
    });
};

export interface CourseReviewCreateInput {
    rating: number;
    comment: string;
}

export interface CourseReviewMutationResult {
    review: CourseReview | null;
    errorMessage?: string;
}

const REVIEW_CREATE_ERROR_MESSAGE = 'Nie udało się dodać opinii.';

export const createMyCourseReview = async (
    courseUuid: string,
    input: CourseReviewCreateInput,
): Promise<CourseReviewMutationResult> => {
    const payload: Record<string, unknown> = {
        rating: input.rating,
        comment: input.comment,
    };

    const response = await api.post(
        myCoursesApiPaths.review.format({ courseUuid }),
        payload,
    );

    return readMutation(response, {
        key: 'review',
        parse: (raw) => rawCourseReviewSchema.parse(raw),
        fallbackMessage: REVIEW_CREATE_ERROR_MESSAGE,
        failureCode: 'MY_COURSE_REVIEW_CREATE_FAILED',
    });
};

export const getMyCourseChat = async (
    courseUuid: string,
): Promise<MyCourseChatPayload> => {
    return queryRequired(
        myCoursesApiPaths.chat.format({ courseUuid }),
        rawMyCourseChatPayloadSchema,
    );
};

export interface MyCourseChatMessageMutationResult {
    message: MyCourseChatMessage | null;
    errorMessage?: string;
}

const CHAT_MESSAGE_SEND_ERROR_MESSAGE = 'Nie udało się wysłać wiadomości.';

export const sendMyCourseChatMessage = async (
    input: SendMyCourseChatMessage,
): Promise<MyCourseChatMessageMutationResult> => {
    const response = await api.post(
        myCoursesApiPaths.chatMessages.format({ courseUuid: input.courseUuid }),
        { body: input.body },
    );

    return readMutation(response, {
        key: 'message',
        parse: (raw) => rawMyCourseChatMessageSchema.parse(raw),
        fallbackMessage: CHAT_MESSAGE_SEND_ERROR_MESSAGE,
        failureCode: 'MY_COURSE_CHAT_MESSAGE_SEND_FAILED',
    });
};

export const markMyCourseChatRead = async (
    courseUuid: string,
): Promise<MutationResult<'read'>> => {
    const response = await api.post(
        myCoursesApiPaths.chatRead.format({ courseUuid }),
    );
    return readMutation(response, {
        key: 'read',
        fallbackMessage:
            'Nie udało się oznaczyć wiadomości jako przeczytanych.',
        failureCode: 'MY_COURSE_CHAT_READ_FAILED',
    });
};
