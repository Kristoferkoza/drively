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
import { completeLessonSchema, noShowLessonSchema } from './schemas';
import type { CancelLessonInput } from './schemas';

const LESSON_PROPOSAL_SUCCESS_DESCRIPTION = [
    'Termin rezerwuje slot instruktora do czasu decyzji kursanta albo',
    'wygaśnięcia propozycji.',
].join(' ');

const getLessonPaths = (schoolUuid: string, courseUuid?: string) => {
    const paths = [
        myCourseRoutes.list.format(),
        schoolRoutes.dashboard.format({ schoolUuid }),
        schoolRoutes.lessonTab.format({ schoolUuid, tab: 'nadchodzace' }),
        schoolRoutes.lessonTab.format({ schoolUuid, tab: 'przeszle' }),
        schoolRoutes.lessonCalendar.format({ schoolUuid }),
        myCourseRoutes.drivingHourBalances.format(),
    ];

    if (courseUuid) {
        paths.push(schoolRoutes.student.format({ schoolUuid, courseUuid }));
    }

    return paths;
};

const createLessonMutation = createMutationAction<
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
    revalidate: ({ input }) =>
        getLessonPaths(input.schoolUuid, input.payload.enrollmentUuid),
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
    errorMessage: 'Nie udało się zaplanować lekcji.',
    logLabel: 'createLessonAction',
});

const rescheduleLessonMutation = createMutationAction<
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
    revalidate: ({ input }) =>
        getLessonPaths(input.schoolUuid, input.payload.enrollmentUuid),
    success: () => ({
        success: true,
        message: 'Termin lekcji został zmieniony.',
    }),
    invalidMessage: 'Uzupełnij poprawnie dane lekcji.',
    errorMessage: 'Nie udało się zmienić terminu lekcji.',
    logLabel: 'rescheduleLessonAction',
});

const cancelLessonMutation = createMutationAction<CancelLessonInput, Response>({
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

export const createLessonAction = async (
    previousState: LessonFormState,
    formData: FormData,
): Promise<LessonFormState> => createLessonMutation(previousState, formData);

export const rescheduleLessonAction = async (
    previousState: LessonFormState,
    formData: FormData,
): Promise<LessonFormState> =>
    rescheduleLessonMutation(previousState, formData);

export const cancelLessonAction = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> => cancelLessonMutation(previousState, formData);

export const completeLessonAction = async (
    schoolUuid: string,
    lessonUuid: string,
    completionNote = '',
): Promise<FormState> => {
    const parsed = completeLessonSchema.safeParse({
        schoolUuid,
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
                    schoolUuid: input.schoolUuid,
                    lessonUuid: input.lessonUuid,
                }),
                { completionNote: input.completionNote },
            ),
        isSuccess: responseSucceeded,
        revalidate: () => getLessonPaths(input.schoolUuid),
        success: () => ({
            success: true,
            message: 'Lekcja została oznaczona jako zakończona.',
        }),
        errorMessage: 'Nie udało się oznaczyć lekcji jako zakończonej.',
        logLabel: 'completeLessonAction',
    });
};

export const markLessonNoShowAction = async (
    schoolUuid: string,
    lessonUuid: string,
    note = '',
): Promise<FormState> => {
    const parsed = noShowLessonSchema.safeParse({
        schoolUuid,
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
                    schoolUuid: input.schoolUuid,
                    lessonUuid: input.lessonUuid,
                }),
                { note: input.note },
            ),
        isSuccess: responseSucceeded,
        revalidate: () => getLessonPaths(input.schoolUuid),
        success: () => ({
            success: true,
            message: 'Nieobecność została oznaczona.',
        }),
        errorMessage: 'Nie udało się oznaczyć nieobecności.',
        logLabel: 'markLessonNoShowAction',
    });
};
