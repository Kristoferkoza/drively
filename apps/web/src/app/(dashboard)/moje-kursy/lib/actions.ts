'use server';

import {
    createMutationAction,
    runMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import { myCourseRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import {
    cancelMyCourseLesson,
    createMyCourseReview,
    createMyCourseStateExam,
    markMyCourseChatRead,
    recordMyCourseTheoryResult,
    rescheduleMyCourseLesson,
    reserveMyCourseLesson,
    respondToMyCourseInstructorProposal,
    respondToMyCourseLessonProposal,
    sendMyCourseChatMessage,
    signMyCourseLessonCard,
} from './api';
import {
    cancelMyCourseLessonSchema,
    createMyCourseReviewSchema,
    createMyCourseStateExamSchema,
    myCourseInstructorProposalResponseSchema,
    myCourseLessonProposalResponseSchema,
    recordMyCourseTheoryResultSchema,
    rescheduleMyCourseLessonSchema,
    reserveMyCourseLessonSchema,
    sendMyCourseChatMessageSchema,
    signMyCourseLessonCardSchema,
    type CancelMyCourseLesson,
    type CreateMyCourseReview,
    type CreateMyCourseStateExam,
    type MyCourseInstructorProposalResponse,
    type MyCourseLessonProposalResponse,
    type RecordMyCourseTheoryResult,
    type RescheduleMyCourseLesson,
    type ReserveMyCourseLesson,
    type SendMyCourseChatMessage,
    type SignMyCourseLessonCard,
} from './schemas';

const INVALID_DATA_MESSAGE = 'Nieprawidłowe dane egzaminu.';
const LESSON_CARD_SIGN_ERROR_MESSAGE = 'Nie udało się podpisać karty jazdy.';
const UNEXPECTED_ERROR_MESSAGE = 'Nie udało się zapisać egzaminu.';

const COURSE_PATHS = (courseUuid: string) => [
    myCourseRoutes.list.format(),
    myCourseRoutes.details.format({ courseUuid }),
];

const getStateExamInput = (
    formData: FormData,
): ValidationResult<CreateMyCourseStateExam> => {
    const parsed = createMyCourseStateExamSchema.safeParse({
        examType: String(formData.get('examType') ?? ''),
        scheduledDate: String(formData.get('scheduledDate') ?? ''),
        scheduledTime: String(formData.get('scheduledTime') ?? ''),
        resultNote: String(formData.get('resultNote') ?? ''),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

const RESULT_ERROR_MESSAGE = 'Nie udało się zapisać wyniku egzaminu.';

const getTheoryResultInput = (
    formData: FormData,
): ValidationResult<RecordMyCourseTheoryResult> => {
    const parsed = recordMyCourseTheoryResultSchema.safeParse({
        examUuid: String(formData.get('examUuid') ?? ''),
        result: String(formData.get('result') ?? ''),
        expectedUpdatedAt: String(formData.get('expectedUpdatedAt') ?? ''),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

export const recordMyCourseTheoryResultAction = async (
    courseUuid: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getTheoryResultInput,
        mutate: (input) => recordMyCourseTheoryResult(courseUuid, input),
        isSuccess: (result) => Boolean(result.exam),
        revalidate: () => COURSE_PATHS(courseUuid),
        success: ({ input }) => ({
            success: true,
            message:
                input.result === 'PASSED'
                    ? 'Zapisano: egzamin teoretyczny zdany.'
                    : 'Zapisano: egzamin teoretyczny niezdany.',
        }),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? RESULT_ERROR_MESSAGE,
        }),
        invalidMessage: INVALID_DATA_MESSAGE,
        errorMessage: RESULT_ERROR_MESSAGE,
        logLabel: 'recordMyCourseTheoryResultAction',
    });

    return mutation(_prev, formData);
};

export const createMyCourseStateExamAction = async (
    courseUuid: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getStateExamInput,
        mutate: (input) =>
            createMyCourseStateExam(courseUuid, {
                examKind: 'STATE',
                examType: input.examType,
                status: 'SCHEDULED',
                scheduledAt: input.scheduledAt,
                resultNote: input.resultNote,
            }),
        isSuccess: (result) => Boolean(result.exam),
        revalidate: () => COURSE_PATHS(courseUuid),
        success: () => ({
            success: true,
            message: 'Termin egzaminu WORD został zapisany.',
        }),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? UNEXPECTED_ERROR_MESSAGE,
        }),
        invalidMessage: INVALID_DATA_MESSAGE,
        errorMessage: UNEXPECTED_ERROR_MESSAGE,
        logLabel: 'createMyCourseStateExamAction',
    });

    return mutation(_prev, formData);
};

const getInstructorProposalResponseInput = (
    formData: FormData,
): ValidationResult<MyCourseInstructorProposalResponse> => {
    const parsed = myCourseInstructorProposalResponseSchema.safeParse({
        courseUuid: String(formData.get('courseUuid') ?? ''),
        proposalUuid: String(formData.get('proposalUuid') ?? ''),
        accepted: String(formData.get('accepted') ?? ''),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

const getLessonReservationInput = (
    formData: FormData,
): ValidationResult<ReserveMyCourseLesson> => {
    const parsed = reserveMyCourseLessonSchema.safeParse({
        courseUuid: String(formData.get('courseUuid') ?? ''),
        bookableSlotUuid: String(formData.get('bookableSlotUuid') ?? ''),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

const getLessonProposalResponseInput = (
    formData: FormData,
): ValidationResult<MyCourseLessonProposalResponse> => {
    const parsed = myCourseLessonProposalResponseSchema.safeParse({
        courseUuid: String(formData.get('courseUuid') ?? ''),
        lessonUuid: String(formData.get('lessonUuid') ?? ''),
        accepted: String(formData.get('accepted') ?? ''),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

export const reserveMyCourseLessonAction = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getLessonReservationInput,
        mutate: reserveMyCourseLesson,
        isSuccess: (result) => Boolean(result.lesson),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? 'Nie udało się zarezerwować jazdy.',
        }),
        revalidate: ({ input }) => COURSE_PATHS(input.courseUuid),
        success: () => ({
            success: true,
            message: 'Jazda została zarezerwowana.',
            description:
                'Termin trafił do Twojego kursu oraz planu instruktora.',
        }),
        invalidMessage: 'Wybierz dostępny termin jazdy.',
        errorMessage: 'Nie udało się zarezerwować jazdy.',
        logLabel: 'reserveMyCourseLessonAction',
    });

    return mutation(_prev, formData);
};

const getLessonCancelInput = (
    formData: FormData,
): ValidationResult<CancelMyCourseLesson> => {
    const parsed = cancelMyCourseLessonSchema.safeParse({
        courseUuid: String(formData.get('courseUuid') ?? ''),
        lessonUuid: String(formData.get('lessonUuid') ?? ''),
        reason: String(formData.get('reason') ?? ''),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

const getLessonCardSignInput = (
    formData: FormData,
): ValidationResult<SignMyCourseLessonCard> => {
    const parsed = signMyCourseLessonCardSchema.safeParse({
        courseUuid: String(formData.get('courseUuid') ?? ''),
        lessonUuid: String(formData.get('lessonUuid') ?? ''),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

export const signMyCourseLessonCardAction = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getLessonCardSignInput,
        mutate: signMyCourseLessonCard,
        isSuccess: (result) => Boolean(result.card),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? LESSON_CARD_SIGN_ERROR_MESSAGE,
        }),
        revalidate: ({ input }) => COURSE_PATHS(input.courseUuid),
        success: () => ({
            success: true,
            message: 'Karta jazdy została podpisana.',
            description: 'Podpis trafił do dokumentacji szkoły.',
        }),
        invalidMessage: 'Nieprawidłowe dane podpisu karty jazdy.',
        errorMessage: LESSON_CARD_SIGN_ERROR_MESSAGE,
        logLabel: 'signMyCourseLessonCardAction',
    });

    return mutation(_prev, formData);
};

export const cancelMyCourseLessonAction = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getLessonCancelInput,
        mutate: cancelMyCourseLesson,
        isSuccess: (result) => Boolean(result.lesson),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? 'Nie udało się odwołać jazdy.',
        }),
        revalidate: ({ input }) => COURSE_PATHS(input.courseUuid),
        success: () => ({
            success: true,
            message: 'Jazda została odwołana.',
            description: 'Zwolniony termin wrócił do puli wolnych slotów.',
        }),
        invalidMessage: 'Nieprawidłowe dane odwołania jazdy.',
        errorMessage: 'Nie udało się odwołać jazdy.',
        logLabel: 'cancelMyCourseLessonAction',
    });

    return mutation(_prev, formData);
};

const getLessonRescheduleInput = (
    formData: FormData,
): ValidationResult<RescheduleMyCourseLesson> => {
    const parsed = rescheduleMyCourseLessonSchema.safeParse({
        courseUuid: String(formData.get('courseUuid') ?? ''),
        lessonUuid: String(formData.get('lessonUuid') ?? ''),
        bookableSlotUuid: String(formData.get('bookableSlotUuid') ?? ''),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

export const rescheduleMyCourseLessonAction = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getLessonRescheduleInput,
        mutate: rescheduleMyCourseLesson,
        isSuccess: (result) => Boolean(result.lesson),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? 'Nie udało się przełożyć jazdy.',
        }),
        revalidate: ({ input }) => COURSE_PATHS(input.courseUuid),
        success: () => ({
            success: true,
            message: 'Jazda została przełożona.',
            description:
                'Nowy termin trafił do Twojego kursu i planu instruktora.',
        }),
        invalidMessage: 'Wybierz dostępny nowy termin jazdy.',
        errorMessage: 'Nie udało się przełożyć jazdy.',
        logLabel: 'rescheduleMyCourseLessonAction',
    });

    return mutation(_prev, formData);
};

export const respondToMyCourseLessonProposalAction = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getLessonProposalResponseInput,
        mutate: respondToMyCourseLessonProposal,
        isSuccess: (result) => Boolean(result.lesson),
        failure: ({ result }) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się zapisać odpowiedzi na propozycję jazdy.',
        }),
        revalidate: ({ input }) => COURSE_PATHS(input.courseUuid),
        success: ({ input }) => ({
            success: true,
            message: input.accepted
                ? 'Termin jazdy został potwierdzony.'
                : 'Propozycja terminu została odrzucona.',
        }),
        invalidMessage: 'Nieprawidłowa odpowiedź na propozycję jazdy.',
        errorMessage: 'Nie udało się zapisać odpowiedzi na propozycję jazdy.',
        logLabel: 'respondToMyCourseLessonProposalAction',
    });

    return mutation(_prev, formData);
};

export const respondToMyCourseInstructorProposalAction = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getInstructorProposalResponseInput,
        mutate: respondToMyCourseInstructorProposal,
        isSuccess: (result) => Boolean(result.course),
        failure: ({ result }) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się zapisać odpowiedzi na propozycję instruktora.',
        }),
        revalidate: ({ input }) => COURSE_PATHS(input.courseUuid),
        success: ({ input }) => ({
            success: true,
            message: input.accepted
                ? 'Propozycja instruktora została zaakceptowana.'
                : 'Propozycja instruktora została odrzucona.',
        }),
        invalidMessage: 'Nieprawidłowa odpowiedź na propozycję instruktora.',
        errorMessage:
            'Nie udało się zapisać odpowiedzi na propozycję instruktora.',
        logLabel: 'respondToMyCourseInstructorProposalAction',
    });

    return mutation(_prev, formData);
};

const CHAT_MESSAGE_SEND_ERROR_MESSAGE = 'Nie udało się wysłać wiadomości.';
const CHAT_MESSAGE_INVALID_MESSAGE = 'Wiadomość nie może być pusta.';

const getSendChatMessageInput = (
    formData: FormData,
): ValidationResult<SendMyCourseChatMessage> => {
    const parsed = sendMyCourseChatMessageSchema.safeParse({
        courseUuid: String(formData.get('courseUuid') ?? ''),
        body: String(formData.get('body') ?? ''),
    });

    if (!parsed.success) {
        return {
            success: false,
            message:
                parsed.error.issues[0]?.message ?? CHAT_MESSAGE_INVALID_MESSAGE,
        };
    }

    return { success: true, data: parsed.data };
};

export const sendMyCourseChatMessageAction = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getSendChatMessageInput,
        mutate: sendMyCourseChatMessage,
        isSuccess: (result) => Boolean(result.message),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? CHAT_MESSAGE_SEND_ERROR_MESSAGE,
        }),
        revalidate: ({ input }) => COURSE_PATHS(input.courseUuid),
        success: () => ({
            success: true,
            message: 'Wysłano.',
        }),
        invalidMessage: CHAT_MESSAGE_INVALID_MESSAGE,
        errorMessage: CHAT_MESSAGE_SEND_ERROR_MESSAGE,
        logLabel: 'sendMyCourseChatMessageAction',
    });

    return mutation(_prev, formData);
};

export const markMyCourseChatReadAction = async (
    courseUuid: string,
): Promise<FormState> => {
    return runMutationAction({
        mutate: () => markMyCourseChatRead(courseUuid),
        isSuccess: (result) => Boolean(result.read),
        revalidate: () => COURSE_PATHS(courseUuid),
        success: () => ({ success: true }),
        errorMessage: 'Nie udało się oznaczyć wiadomości jako przeczytanych.',
        logLabel: 'markMyCourseChatReadAction',
    });
};

const REVIEW_CREATE_ERROR_MESSAGE = 'Nie udało się dodać opinii.';

const getReviewInput = (
    formData: FormData,
): ValidationResult<CreateMyCourseReview> => {
    const parsed = createMyCourseReviewSchema.safeParse({
        rating: String(formData.get('rating') ?? ''),
        comment: String(formData.get('comment') ?? ''),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

export const createMyCourseReviewAction = async (
    courseUuid: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getReviewInput,
        mutate: (input) => createMyCourseReview(courseUuid, input),
        isSuccess: (result) => Boolean(result.review),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? REVIEW_CREATE_ERROR_MESSAGE,
        }),
        revalidate: () => COURSE_PATHS(courseUuid),
        success: () => ({
            success: true,
            message: 'Dziękujemy, opinia została dodana.',
        }),
        invalidMessage: 'Wybierz ocenę od 1 do 5.',
        errorMessage: REVIEW_CREATE_ERROR_MESSAGE,
        logLabel: 'createMyCourseReviewAction',
    });

    return mutation(_prev, formData);
};
