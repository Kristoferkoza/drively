'use server';

import {
    createMutationAction,
    responseSucceeded,
    runMutationAction,
} from '@/lib/actions';
import { myCourseRoutes, schoolRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/form-state';

import {
    getLessonErrorState,
    type LessonFormState,
} from '../lesson-action-errors';
import {
    getCancelLessonInput,
    getCreateBackdatedLessonInput,
    getCreateLessonInput,
    getRescheduleLessonInput,
    type BackdatedLessonMutationInput,
    type LessonMutationInput,
    type LessonRescheduleInput,
} from '../lesson-action-payload';
import { completeLessonSchema, noShowLessonSchema } from '../schemas';
import type { CancelLessonInput } from '../schemas';

const LESSON_PROPOSAL_SUCCESS_DESCRIPTION = [
    'Termin jest zarezerwowany u instruktora do decyzji kursanta albo',
    'wygaśnięcia propozycji.',
].join(' ');

const getLessonPaths = (schoolSlug: string, courseUuid?: string) => {
    const paths = [
        myCourseRoutes.list.format(),
        schoolRoutes.dashboard.format({ schoolSlug }),
        schoolRoutes.lessonTab.format({ schoolSlug, tab: 'nadchodzace' }),
        schoolRoutes.lessonTab.format({ schoolSlug, tab: 'przeszle' }),
        schoolRoutes.lessonCalendar.format({ schoolSlug }),
        myCourseRoutes.drivingHourBalances.format(),
    ];

    if (courseUuid) {
        paths.push(schoolRoutes.student.format({ schoolSlug, courseUuid }));
    }

    return paths;
};

export const createLessonAction = createMutationAction<
    LessonMutationInput,
    Response,
    LessonFormState
>({
    parse: getCreateLessonInput,
    mutate: ({ schoolSlug, payload }) =>
        api.post(
            schoolsApiPaths.membershipLessons.format({ schoolSlug }),
            payload,
        ),
    isSuccess: responseSucceeded,
    failure: ({ result }) =>
        getLessonErrorState(
            result,
            'Nie udało się zaplanować lekcji. Spróbuj ponownie za chwilę.',
        ),
    revalidate: ({ input }) =>
        getLessonPaths(input.schoolSlug, input.payload.enrollmentUuid),
    success: ({ input }) => ({
        success: true,
        message: input.payload.requiresStudentConfirmation
            ? 'Propozycja lekcji została wysłana do kursanta.'
            : 'Lekcja została zaplanowana.',
        description: input.payload.requiresStudentConfirmation
            ? LESSON_PROPOSAL_SUCCESS_DESCRIPTION
            : undefined,
    }),
    invalidMessage: 'Uzupełnij poprawnie dane lekcji.',
    errorMessage:
        'Nie udało się zaplanować lekcji. Spróbuj ponownie za chwilę.',
    logLabel: 'createLessonAction',
});

export const recordBackdatedLessonAction = createMutationAction<
    BackdatedLessonMutationInput,
    Response,
    LessonFormState
>({
    parse: getCreateBackdatedLessonInput,
    mutate: ({ schoolSlug, payload }) =>
        api.post(
            schoolsApiPaths.membershipLessonBackdated.format({ schoolSlug }),
            payload,
        ),
    isSuccess: responseSucceeded,
    failure: ({ result }) =>
        getLessonErrorState(
            result,
            'Nie udało się zapisać jazdy. Spróbuj ponownie za chwilę.',
        ),
    revalidate: ({ input }) => getLessonPaths(input.schoolSlug),
    success: () => ({
        success: true,
        message: 'Jazda została zapisana i oznaczona jako zakończona.',
        description: 'Wpis jest widoczny w historii jako dodany później.',
    }),
    invalidMessage: 'Uzupełnij poprawnie dane jazdy.',
    errorMessage: 'Nie udało się zapisać jazdy. Spróbuj ponownie za chwilę.',
    logLabel: 'recordBackdatedLessonAction',
});

export const rescheduleLessonAction = createMutationAction<
    LessonRescheduleInput,
    Response,
    LessonFormState
>({
    parse: getRescheduleLessonInput,
    mutate: ({ schoolSlug, lessonUuid, payload }) =>
        api.patch(
            schoolsApiPaths.membershipLesson.format({
                schoolSlug,
                lessonUuid,
            }),
            payload,
        ),
    isSuccess: responseSucceeded,
    failure: ({ result }) =>
        getLessonErrorState(
            result,
            'Nie udało się zmienić terminu lekcji. Spróbuj ponownie za chwilę.',
        ),
    revalidate: ({ input }) =>
        getLessonPaths(input.schoolSlug, input.payload.enrollmentUuid),
    success: () => ({
        success: true,
        message: 'Termin lekcji został zmieniony.',
    }),
    invalidMessage: 'Uzupełnij poprawnie dane lekcji.',
    errorMessage:
        'Nie udało się zmienić terminu lekcji. Spróbuj ponownie za chwilę.',
    logLabel: 'rescheduleLessonAction',
});

export const cancelLessonAction = createMutationAction<
    CancelLessonInput,
    Response
>({
    parse: getCancelLessonInput,
    mutate: ({ schoolSlug, lessonUuid, reason }) =>
        api.post(
            schoolsApiPaths.membershipLessonCancel.format({
                schoolSlug,
                lessonUuid,
            }),
            { reason },
        ),
    isSuccess: responseSucceeded,
    failure: ({ result }) =>
        getLessonErrorState(
            result,
            'Nie udało się odwołać lekcji. Spróbuj ponownie za chwilę.',
        ),
    revalidate: ({ input }) => getLessonPaths(input.schoolSlug),
    success: () => ({
        success: true,
        message: 'Lekcja została odwołana.',
    }),
    invalidMessage: 'Podaj powód odwołania lekcji.',
    errorMessage: 'Nie udało się odwołać lekcji. Spróbuj ponownie za chwilę.',
    logLabel: 'cancelLessonAction',
});

export const completeLessonAction = async (
    schoolSlug: string,
    lessonUuid: string,
    completionNote = '',
): Promise<FormState> => {
    const parsed = completeLessonSchema.safeParse({
        schoolSlug,
        lessonUuid,
        completionNote,
    });
    if (!parsed.success) {
        return {
            success: false,
            message: 'Notatka po jeździe jest za długa.',
        };
    }

    const input = parsed.data;

    return runMutationAction({
        mutate: () =>
            api.post(
                schoolsApiPaths.membershipLessonComplete.format({
                    schoolSlug: input.schoolSlug,
                    lessonUuid: input.lessonUuid,
                }),
                { completionNote: input.completionNote },
            ),
        isSuccess: responseSucceeded,
        failure: (response) =>
            getLessonErrorState(
                response,
                'Nie udało się oznaczyć lekcji jako zakończonej. Spróbuj ponownie za chwilę.',
            ),
        revalidate: () => getLessonPaths(input.schoolSlug),
        success: () => ({
            success: true,
            message:
                'Jazda zakończona. Karta zajęć czeka na podpis instruktora i kursanta.',
        }),
        errorMessage:
            'Nie udało się oznaczyć lekcji jako zakończonej. Spróbuj ponownie za chwilę.',
        logLabel: 'completeLessonAction',
    });
};

export const markLessonNoShowAction = async (
    schoolSlug: string,
    lessonUuid: string,
    note = '',
): Promise<FormState> => {
    const parsed = noShowLessonSchema.safeParse({
        schoolSlug,
        lessonUuid,
        note,
    });
    if (!parsed.success) {
        return {
            success: false,
            message: 'Notatka jest za długa.',
        };
    }

    const input = parsed.data;

    return runMutationAction({
        mutate: () =>
            api.post(
                schoolsApiPaths.membershipLessonNoShow.format({
                    schoolSlug: input.schoolSlug,
                    lessonUuid: input.lessonUuid,
                }),
                { note: input.note },
            ),
        isSuccess: responseSucceeded,
        failure: (response) =>
            getLessonErrorState(
                response,
                'Nie udało się oznaczyć nieobecności. Spróbuj ponownie za chwilę.',
            ),
        revalidate: () => getLessonPaths(input.schoolSlug),
        success: () => ({
            success: true,
            message: 'Nieobecność została oznaczona.',
        }),
        errorMessage:
            'Nie udało się oznaczyć nieobecności. Spróbuj ponownie za chwilę.',
        logLabel: 'markLessonNoShowAction',
    });
};
