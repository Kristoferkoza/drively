import 'server-only';

import {
    rawDrivingLessonSchema,
    type DrivingLesson,
} from '@/lib/lesson/schemas';
import { api, query } from '@/server';
import { myCoursesApiPaths } from '@/server/api-paths/my-courses';
import { readMutation, type MutationResult } from '@/server/read-mutation';

import {
    rawMyCourseLessonCardSchema,
    rawMyCourseLessonCardsSchema,
    rawMyCourseSchema,
    type CancelMyCourseLesson,
    type MyCourse,
    type MyCourseInstructorProposalResponse,
    type MyCourseLessonCard,
    type MyCourseLessonProposalResponse,
    type RescheduleMyCourseLesson,
    type ReserveMyCourseLesson,
    type SignMyCourseLessonCard,
} from '../schemas';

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
