import 'server-only';

import { cache } from 'react';

import { parseApiErrorMessage } from '@/lib/api-errors';
import {
    rawCourseExamSchema,
    type CourseExam,
    type CourseExamStatus,
} from '@/lib/course-exams/schemas';
import {
    rawCourseDocumentSchema,
    rawCourseReadinessSchema,
    type CourseDocument,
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

import {
    rawStudentCalendarRangeSchema,
    type StudentCalendarRange,
} from '../_calendar/student-calendar-schemas';
import {
    rawCourseReviewSchema,
    rawMyCourseChatMessageSchema,
    rawMyCourseChatPayloadSchema,
    rawMyCourseSchema,
    rawMyCoursesSchema,
    type CancelMyCourseLesson,
    type CourseReview,
    type CreateMyCourseStateExam,
    type MyCourse,
    type MyCourseChatMessage,
    type MyCourseChatPayload,
    type MyCourseInstructorProposalResponse,
    type MyCourseLessonProposalResponse,
    type RescheduleMyCourseLesson,
    type ReserveMyCourseLesson,
    type SendMyCourseChatMessage,
} from './schemas';
import type { MyServiceOrderParams } from './service-order-params';
import {
    rawMyServiceOrderSchema,
    rawMyServiceOrdersResponseSchema,
    type MyServiceOrder,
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
            fallbackStatuses: [401, 403, 404],
        },
    );
};

export const getMyServiceOrder = async (
    orderUuid: string,
): Promise<MyServiceOrder | null> => {
    return query(
        myCoursesApiPaths.serviceOrder.format({ orderUuid }),
        rawMyServiceOrderSchema,
        { nullableStatuses: [401, 403, 404] },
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
            fallbackStatuses: [401, 403, 404],
        },
    );
};

export const getMyCourses = async (): Promise<MyCourse[]> => {
    return query(myCoursesApiPaths.list.format(), rawMyCoursesSchema, {
        fallback: [],
        fallbackStatuses: [401, 403, 404],
    });
};

export const getMyCourse = cache(
    async (uuid: string): Promise<MyCourse | null> =>
        query(
            myCoursesApiPaths.detail.format({ courseUuid: uuid }),
            rawMyCourseSchema,
            { nullableStatuses: [401, 403, 404] },
        ),
);

interface MyCourseCalendarRangeParams {
    dateFrom: string;
    dateTo: string;
}

const buildMyCourseCalendarRangeParams = ({
    dateFrom,
    dateTo,
}: MyCourseCalendarRangeParams): QueryParams => ({ dateFrom, dateTo });

export const getMyCourseCalendarRange = async (
    uuid: string,
    params: MyCourseCalendarRangeParams,
): Promise<StudentCalendarRange | null> => {
    return query(
        myCoursesApiPaths.calendarRange.format({ courseUuid: uuid }),
        rawStudentCalendarRangeSchema,
        {
            params: buildMyCourseCalendarRangeParams(params),
            nullableStatuses: [400, 401, 403, 404],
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

    if (
        response.status === 400 ||
        response.status === 403 ||
        response.status === 404
    ) {
        return {
            lesson: null,
            errorMessage: await parseApiErrorMessage(
                response,
                LESSON_RESERVATION_ERROR_MESSAGE,
            ),
        };
    }
    if (!response.ok) {
        throw new Error('MY_COURSE_LESSON_RESERVATION_FAILED');
    }

    const raw = await response.json();
    return { lesson: rawDrivingLessonSchema.parse(raw) };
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

    if (
        response.status === 400 ||
        response.status === 403 ||
        response.status === 404
    ) {
        return {
            lesson: null,
            errorMessage: await parseApiErrorMessage(
                response,
                LESSON_PROPOSAL_RESPONSE_ERROR_MESSAGE,
            ),
        };
    }
    if (!response.ok) {
        throw new Error('MY_COURSE_LESSON_PROPOSAL_RESPONSE_FAILED');
    }

    const raw = await response.json();
    return { lesson: rawDrivingLessonSchema.parse(raw) };
};

const LESSON_CANCEL_ERROR_MESSAGE = 'Nie udało się odwołać jazdy.';
const LESSON_RESCHEDULE_ERROR_MESSAGE = 'Nie udało się przełożyć jazdy.';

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

    if (
        response.status === 400 ||
        response.status === 403 ||
        response.status === 404
    ) {
        return {
            lesson: null,
            errorMessage: await parseApiErrorMessage(
                response,
                LESSON_CANCEL_ERROR_MESSAGE,
            ),
        };
    }
    if (!response.ok) {
        throw new Error('MY_COURSE_LESSON_CANCEL_FAILED');
    }

    const raw = await response.json();
    return { lesson: rawDrivingLessonSchema.parse(raw) };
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

    if (
        response.status === 400 ||
        response.status === 403 ||
        response.status === 404
    ) {
        return {
            lesson: null,
            errorMessage: await parseApiErrorMessage(
                response,
                LESSON_RESCHEDULE_ERROR_MESSAGE,
            ),
        };
    }
    if (!response.ok) {
        throw new Error('MY_COURSE_LESSON_RESCHEDULE_FAILED');
    }

    const raw = await response.json();
    return { lesson: rawDrivingLessonSchema.parse(raw) };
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

    if (
        response.status === 400 ||
        response.status === 403 ||
        response.status === 404
    ) {
        return {
            course: null,
            errorMessage: await parseApiErrorMessage(
                response,
                INSTRUCTOR_PROPOSAL_RESPONSE_ERROR_MESSAGE,
            ),
        };
    }
    if (!response.ok) {
        throw new Error('MY_COURSE_INSTRUCTOR_PROPOSAL_RESPONSE_FAILED');
    }

    const raw = await response.json();
    return { course: rawMyCourseSchema.parse(raw) };
};

export const getMyCourseReadiness = cache(
    async (uuid: string): Promise<CourseReadiness | null> =>
        query(
            myCoursesApiPaths.readiness.format({ courseUuid: uuid }),
            rawCourseReadinessSchema,
            { nullableStatuses: [401, 403, 404] },
        ),
);

const STATE_EXAM_CREATE_ERROR_MESSAGE = 'Nie udało się zapisać egzaminu.';

type MyCourseStateExamWriteInput = CreateMyCourseStateExam & {
    examKind: 'STATE';
    status: CourseExamStatus;
    theoryPoints?: number | null;
    practicePassed?: boolean | null;
};

export const createMyCourseStateExam = async (
    uuid: string,
    input: MyCourseStateExamWriteInput,
): Promise<{ exam: CourseExam | null; errorMessage?: string }> => {
    const payload: Record<string, unknown> = {
        examKind: input.examKind,
        examType: input.examType,
        status: input.status,
        scheduledAt: input.scheduledAt || null,
        theoryPoints: input.theoryPoints ?? null,
        practicePassed: input.practicePassed ?? null,
        resultNote: input.resultNote ?? '',
    };
    const response = await api.post(
        myCoursesApiPaths.exams.format({ courseUuid: uuid }),
        payload,
    );
    if (
        response.status === 400 ||
        response.status === 403 ||
        response.status === 404
    ) {
        return {
            exam: null,
            errorMessage: await parseApiErrorMessage(
                response,
                STATE_EXAM_CREATE_ERROR_MESSAGE,
            ),
        };
    }
    if (!response.ok) {
        throw new Error('MY_COURSE_EXAM_CREATE_FAILED');
    }

    const raw = await response.json();
    return { exam: rawCourseExamSchema.parse(raw) };
};

export const uploadMyCourseDocumentFile = async (
    courseUuid: string,
    documentUuid: string,
    formData: FormData,
): Promise<CourseDocument | null> => {
    const response = await api.postForm(
        myCoursesApiPaths.documentUpload.format({
            courseUuid,
            documentUuid,
        }),
        formData,
    );

    if (
        response.status === 400 ||
        response.status === 403 ||
        response.status === 404
    ) {
        return null;
    }
    if (!response.ok) {
        throw new Error('MY_COURSE_DOCUMENT_UPLOAD_FAILED');
    }

    const raw = await response.json();
    return rawCourseDocumentSchema.parse(raw);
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

    if (
        response.status === 400 ||
        response.status === 403 ||
        response.status === 404
    ) {
        return {
            review: null,
            errorMessage: await parseApiErrorMessage(
                response,
                REVIEW_CREATE_ERROR_MESSAGE,
            ),
        };
    }
    if (!response.ok) {
        throw new Error('MY_COURSE_REVIEW_CREATE_FAILED');
    }

    const raw = await response.json();
    return { review: rawCourseReviewSchema.parse(raw) };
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

    if (
        response.status === 400 ||
        response.status === 403 ||
        response.status === 404
    ) {
        return {
            message: null,
            errorMessage: await parseApiErrorMessage(
                response,
                CHAT_MESSAGE_SEND_ERROR_MESSAGE,
            ),
        };
    }
    if (!response.ok) {
        throw new Error('MY_COURSE_CHAT_MESSAGE_SEND_FAILED');
    }

    const raw = await response.json();
    return { message: rawMyCourseChatMessageSchema.parse(raw) };
};

export const markMyCourseChatRead = async (
    courseUuid: string,
): Promise<boolean> => {
    const response = await api.post(
        myCoursesApiPaths.chatRead.format({ courseUuid }),
    );
    return response.ok;
};
