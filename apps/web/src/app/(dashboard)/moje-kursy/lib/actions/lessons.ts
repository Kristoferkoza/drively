'use server';

import { parseISO } from 'date-fns';
import { z } from 'zod';

import { createMutationAction, type ValidationResult } from '@/lib/actions';
import { getStringValue } from '@/lib/forms/form-data';
import { toValidationResult } from '@/lib/forms/to-validation-result';
import type { FormState } from '@/types/form-state';

import { getMyCourseBookableDays } from '../api/courses';
import {
    cancelMyCourseLesson,
    rescheduleMyCourseLesson,
    reserveMyCourseLesson,
    respondToMyCourseInstructorProposal,
    respondToMyCourseLessonProposal,
    signMyCourseLessonCard,
} from '../api/lessons';
import { COURSE_PATHS } from '../course-paths';
import {
    cancelMyCourseLessonSchema,
    myCourseInstructorProposalResponseSchema,
    myCourseLessonProposalResponseSchema,
    rescheduleMyCourseLessonSchema,
    reserveMyCourseLessonSchema,
    signMyCourseLessonCardSchema,
    type CancelMyCourseLesson,
    type MyCourseInstructorProposalResponse,
    type MyCourseLessonProposalResponse,
    type RescheduleMyCourseLesson,
    type ReserveMyCourseLesson,
    type SignMyCourseLessonCard,
} from '../schemas';

const LESSON_CARD_SIGN_ERROR_MESSAGE = 'Nie udało się podpisać karty jazdy.';

const getInstructorProposalResponseInput = (
    formData: FormData,
): ValidationResult<MyCourseInstructorProposalResponse> => {
    const parsed = myCourseInstructorProposalResponseSchema.safeParse({
        courseUuid: getStringValue(formData, 'courseUuid'),
        proposalUuid: getStringValue(formData, 'proposalUuid'),
        accepted: getStringValue(formData, 'accepted'),
    });

    return toValidationResult(parsed);
};

const getLessonReservationInput = (
    formData: FormData,
): ValidationResult<ReserveMyCourseLesson> => {
    const parsed = reserveMyCourseLessonSchema.safeParse({
        courseUuid: getStringValue(formData, 'courseUuid'),
        bookableSlotUuid: getStringValue(formData, 'bookableSlotUuid'),
    });

    return toValidationResult(parsed);
};

const getLessonProposalResponseInput = (
    formData: FormData,
): ValidationResult<MyCourseLessonProposalResponse> => {
    const parsed = myCourseLessonProposalResponseSchema.safeParse({
        courseUuid: getStringValue(formData, 'courseUuid'),
        lessonUuid: getStringValue(formData, 'lessonUuid'),
        accepted: getStringValue(formData, 'accepted'),
    });

    return toValidationResult(parsed);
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
        courseUuid: getStringValue(formData, 'courseUuid'),
        lessonUuid: getStringValue(formData, 'lessonUuid'),
        reason: getStringValue(formData, 'reason'),
    });

    return toValidationResult(parsed);
};

const getLessonCardSignInput = (
    formData: FormData,
): ValidationResult<SignMyCourseLessonCard> => {
    const parsed = signMyCourseLessonCardSchema.safeParse({
        courseUuid: getStringValue(formData, 'courseUuid'),
        lessonUuid: getStringValue(formData, 'lessonUuid'),
    });

    return toValidationResult(parsed);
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
            description: 'Zwolniony termin znów jest wolny u instruktora.',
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
        courseUuid: getStringValue(formData, 'courseUuid'),
        lessonUuid: getStringValue(formData, 'lessonUuid'),
        bookableSlotUuid: getStringValue(formData, 'bookableSlotUuid'),
    });

    return toValidationResult(parsed);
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

const bookableDaysInputSchema = z.object({
    courseUuid: z.uuid(),
    month: z.iso.date(),
});

// A read: the date picker asks for the marked days of each month it turns to.
export const getMyCourseBookableDaysAction = async (
    courseUuid: string,
    month: string,
): Promise<readonly string[] | null> => {
    const parsed = bookableDaysInputSchema.safeParse({ courseUuid, month });
    if (!parsed.success) return null;

    return getMyCourseBookableDays(
        parsed.data.courseUuid,
        parseISO(parsed.data.month),
    );
};
