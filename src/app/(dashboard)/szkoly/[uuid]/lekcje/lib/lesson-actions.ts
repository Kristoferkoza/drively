'use server';

import {
    createMutationAction,
    responseSucceeded,
    runMutationAction,
} from '@/lib/actions';
import { myCourseRoutes, schoolRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';

import {
    getLessonErrorState,
    type LessonFormState,
} from './lesson-action-errors';
import {
    getCancelLessonInput,
    getCreateLessonInput,
    getRescheduleLessonInput,
    type LessonMutationInput,
    type LessonRescheduleInput,
} from './lesson-action-payload';
import type { CancelLessonInput } from './schemas';

const getLessonPaths = (schoolUuid: string) => [
    myCourseRoutes.list.format(),
    schoolRoutes.dashboard.format({ schoolUuid }),
    schoolRoutes.lessonTab.format({ schoolUuid, tab: 'nadchodzace' }),
    schoolRoutes.lessonTab.format({ schoolUuid, tab: 'przeszle' }),
];

export const createLessonAction = createMutationAction<
    LessonMutationInput,
    Response,
    LessonFormState
>({
    parse: getCreateLessonInput,
    mutate: ({ schoolUuid, payload }) =>
        api.post(
            schoolsApiPaths.membershipLessons.format({ schoolUuid }),
            payload,
        ),
    isSuccess: responseSucceeded,
    failure: ({ result }) =>
        getLessonErrorState(result, 'Nie udało się zaplanować lekcji.'),
    revalidate: ({ input }) => getLessonPaths(input.schoolUuid),
    success: () => ({
        success: true,
        message: 'Lekcja została zaplanowana.',
    }),
    invalidMessage: 'Uzupełnij poprawnie dane lekcji.',
    errorMessage: 'Nie udało się zaplanować lekcji.',
    logLabel: 'createLessonAction',
});

export const rescheduleLessonAction = createMutationAction<
    LessonRescheduleInput,
    Response,
    LessonFormState
>({
    parse: getRescheduleLessonInput,
    mutate: ({ schoolUuid, lessonUuid, payload }) =>
        api.patch(
            schoolsApiPaths.membershipLesson.format({
                schoolUuid,
                lessonUuid,
            }),
            payload,
        ),
    isSuccess: responseSucceeded,
    failure: ({ result }) =>
        getLessonErrorState(result, 'Nie udało się zmienić terminu lekcji.'),
    revalidate: ({ input }) => getLessonPaths(input.schoolUuid),
    success: () => ({
        success: true,
        message: 'Termin lekcji został zmieniony.',
    }),
    invalidMessage: 'Uzupełnij poprawnie dane lekcji.',
    errorMessage: 'Nie udało się zmienić terminu lekcji.',
    logLabel: 'rescheduleLessonAction',
});

export const cancelLessonAction = createMutationAction<
    CancelLessonInput,
    Response
>({
    parse: getCancelLessonInput,
    mutate: ({ schoolUuid, lessonUuid, reason }) =>
        api.post(
            schoolsApiPaths.membershipLessonCancel.format({
                schoolUuid,
                lessonUuid,
            }),
            { reason },
        ),
    isSuccess: responseSucceeded,
    failure: ({ result }) =>
        getLessonErrorState(result, 'Nie udało się odwołać lekcji.'),
    revalidate: ({ input }) => getLessonPaths(input.schoolUuid),
    success: () => ({
        success: true,
        message: 'Lekcja została odwołana.',
    }),
    invalidMessage: 'Podaj powód odwołania lekcji.',
    errorMessage: 'Nie udało się odwołać lekcji.',
    logLabel: 'cancelLessonAction',
});

export const completeLessonAction = async (
    schoolUuid: string,
    lessonUuid: string,
): Promise<FormState> => {
    return runMutationAction({
        mutate: () =>
            api.post(
                schoolsApiPaths.membershipLessonComplete.format({
                    schoolUuid,
                    lessonUuid,
                }),
            ),
        isSuccess: responseSucceeded,
        revalidate: () => getLessonPaths(schoolUuid),
        success: () => ({
            success: true,
            message: 'Lekcja została oznaczona jako zakończona.',
        }),
        errorMessage: 'Nie udało się oznaczyć lekcji jako zakończonej.',
        logLabel: 'completeLessonAction',
    });
};
