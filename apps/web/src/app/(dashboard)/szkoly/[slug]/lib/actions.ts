'use server';

import { createMutationAction, responseSucceeded } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import {
    rawAvailabilityChangePreviewSchema,
    type AvailabilityChangePreview,
} from '@/lib/availability';
import {
    PREFERRED_LESSON_DURATION_CHOICES_LABEL,
    isPreferredLessonDurationMinutes,
    type PreferredLessonDurationMinutes,
} from '@/lib/lesson/preferred-lesson-duration';
import { schoolRoutes } from '@/lib/routes/schools';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/form-state';

import { createAvailabilityAction } from './availability-action-factory';
import {
    getCreateDateExceptionsInput,
    getDateExceptionsAvailabilityInput,
    getDeleteDateExceptionInput,
    getWeeklyAvailabilityInput,
} from './availability-payload';
import { getAvailabilityPaths } from './availability-revalidation';
import { sendUntilFailure } from './send-until-failure';

type AvailabilityPreviewState =
    | { success: true; preview: AvailabilityChangePreview }
    | { success: false; message: string };

interface InstructorPreferredLessonDurationInput {
    schoolSlug: string;
    instructorUuid?: string;
    preferredLessonDurationMinutes: PreferredLessonDurationMinutes;
}

const AVAILABILITY_PREVIEW_ERROR_MESSAGE =
    'Nie udało się przygotować podglądu zmiany dostępności.';
const CREATE_DATE_EXCEPTION_ERROR_MESSAGE =
    'Nie udało się dodać wyjątku dostępności.';
const DELETE_DATE_EXCEPTION_ERROR_MESSAGE =
    'Nie udało się usunąć wyjątku dostępności.';
const INSTRUCTOR_PREFERENCES_ERROR_MESSAGE =
    'Nie udało się zapisać preferowanej długości zajęć.';

const getInstructorPreferencePaths = (schoolSlug: string) => [
    schoolRoutes.mySchedule.format({ schoolSlug }),
    schoolRoutes.lessonCalendar.format({ schoolSlug }),
];

// Office manages a colleague's absence from the staff card, not
// their own schedule, so the pages that need a fresh read differ from the
// "me" actions above.
const getInstructorAvailabilityPaths = (
    schoolSlug: string,
    instructorUuid: string,
) => [
    schoolRoutes.staffMember.format({ schoolSlug, staffUuid: instructorUuid }),
    schoolRoutes.lessonCalendar.format({ schoolSlug }),
];

const getInstructorPreferredLessonDurationInput = (
    formData: FormData,
):
    | { success: true; data: InstructorPreferredLessonDurationInput }
    | { success: false; message: string } => {
    const schoolSlugValue = formData.get('schoolSlug');
    const instructorUuidValue = formData.get('instructorUuid');
    const durationValue = formData.get('preferredLessonDurationMinutes');
    const schoolSlug =
        typeof schoolSlugValue === 'string' ? schoolSlugValue.trim() : '';
    const instructorUuid =
        typeof instructorUuidValue === 'string'
            ? instructorUuidValue.trim()
            : '';
    const preferredLessonDurationMinutes = Number(durationValue);

    if (!schoolSlug) {
        return {
            success: false,
            message: 'Nie udało się rozpoznać szkoły jazdy.',
        };
    }

    if (!isPreferredLessonDurationMinutes(preferredLessonDurationMinutes)) {
        return {
            success: false,
            message: `Wybierz preferowaną długość zajęć: ${PREFERRED_LESSON_DURATION_CHOICES_LABEL}.`,
        };
    }

    return {
        success: true,
        data: {
            schoolSlug,
            instructorUuid: instructorUuid || undefined,
            preferredLessonDurationMinutes,
        },
    };
};

const updateMyAvailabilityMutation = createAvailabilityAction({
    parse: getWeeklyAvailabilityInput,
    getEndpoint: (schoolSlug) =>
        schoolsApiPaths.membershipOwnAvailability.format({ schoolSlug }),
    successMessage: 'Dostępność instruktora została zapisana.',
    fallbackErrorMessage: 'Nie udało się zapisać dostępności instruktora.',
    logLabel: 'updateMyAvailabilityAction',
});

export const updateInstructorPreferredLessonDurationAction =
    createMutationAction<InstructorPreferredLessonDurationInput, Response>({
        parse: getInstructorPreferredLessonDurationInput,
        mutate: ({ schoolSlug, ...payload }) =>
            api.patch(
                schoolsApiPaths.membershipCalendarInstructorPreferences.format({
                    schoolSlug,
                }),
                payload,
            ),
        isSuccess: responseSucceeded,
        failure: async ({ result }) => ({
            success: false,
            message: await parseApiErrorMessage(
                result,
                INSTRUCTOR_PREFERENCES_ERROR_MESSAGE,
            ),
        }),
        revalidate: ({ input }) =>
            getInstructorPreferencePaths(input.schoolSlug),
        success: ({ input }) => ({
            success: true,
            message: `Preferowana długość zajęć została ustawiona na ${input.preferredLessonDurationMinutes} minut.`,
        }),
        errorMessage: INSTRUCTOR_PREFERENCES_ERROR_MESSAGE,
        logLabel: 'updateInstructorPreferredLessonDurationAction',
    });

export const createMyAvailabilityDateExceptionsAction = createMutationAction({
    parse: getCreateDateExceptionsInput,
    mutate: ({ schoolSlug, exceptions }) =>
        sendUntilFailure(exceptions, (exception) =>
            api.post(
                schoolsApiPaths.membershipOwnAvailabilityDateExceptions.format({
                    schoolSlug,
                }),
                exception,
            ),
        ),
    isSuccess: responseSucceeded,
    failure: async ({ result }) => ({
        success: false,
        message: await parseApiErrorMessage(
            result,
            CREATE_DATE_EXCEPTION_ERROR_MESSAGE,
        ),
    }),
    revalidate: ({ input }) => getAvailabilityPaths(input.schoolSlug),
    success: ({ input }) => ({
        success: true,
        message:
            input.exceptions.length > 1
                ? 'Wyjątki dostępności zostały dodane.'
                : 'Wyjątek dostępności został dodany.',
    }),
    errorMessage: CREATE_DATE_EXCEPTION_ERROR_MESSAGE,
    logLabel: 'createMyAvailabilityDateExceptionsAction',
});

export const deleteMyAvailabilityDateExceptionAction = createMutationAction({
    parse: getDeleteDateExceptionInput,
    mutate: ({ schoolSlug, exceptionUuids }) =>
        sendUntilFailure(exceptionUuids, (exceptionUuid) =>
            api.del(
                schoolsApiPaths.membershipOwnAvailabilityDateException.format({
                    schoolSlug,
                    exceptionUuid,
                }),
            ),
        ),
    isSuccess: responseSucceeded,
    failure: async ({ result }) => ({
        success: false,
        message: await parseApiErrorMessage(
            result,
            DELETE_DATE_EXCEPTION_ERROR_MESSAGE,
        ),
    }),
    revalidate: ({ input }) => getAvailabilityPaths(input.schoolSlug),
    success: ({ input }) => ({
        success: true,
        message:
            input.exceptionUuids.length > 1
                ? 'Zakres niedostępności został usunięty.'
                : 'Wyjątek dostępności został usunięty.',
    }),
    errorMessage: DELETE_DATE_EXCEPTION_ERROR_MESSAGE,
    logLabel: 'deleteMyAvailabilityDateExceptionAction',
});

// An office member with `canManageAvailability` records a colleague's absence
// from the staff card. `instructorUuid` is bound at the call site rather than
// read from the form, so the shared editors stay untouched.
export const createInstructorAvailabilityDateExceptionsAction = async (
    instructorUuid: string,
    previousState: FormState,
    formData: FormData,
): Promise<FormState> =>
    createMutationAction({
        parse: getCreateDateExceptionsInput,
        mutate: ({ schoolSlug, exceptions }) =>
            sendUntilFailure(exceptions, (exception) =>
                api.post(
                    schoolsApiPaths.membershipInstructorAvailabilityDateExceptions.format(
                        { schoolSlug, instructorUuid },
                    ),
                    exception,
                ),
            ),
        isSuccess: responseSucceeded,
        failure: async ({ result }) => ({
            success: false,
            message: await parseApiErrorMessage(
                result,
                CREATE_DATE_EXCEPTION_ERROR_MESSAGE,
            ),
        }),
        revalidate: ({ input }) =>
            getInstructorAvailabilityPaths(input.schoolSlug, instructorUuid),
        success: ({ input }) => ({
            success: true,
            message:
                input.exceptions.length > 1
                    ? 'Wyjątki dostępności zostały dodane.'
                    : 'Wyjątek dostępności został dodany.',
        }),
        errorMessage: CREATE_DATE_EXCEPTION_ERROR_MESSAGE,
        logLabel: 'createInstructorAvailabilityDateExceptionsAction',
    })(previousState, formData);

export const deleteInstructorAvailabilityDateExceptionAction = async (
    instructorUuid: string,
    previousState: FormState,
    formData: FormData,
): Promise<FormState> =>
    createMutationAction({
        parse: getDeleteDateExceptionInput,
        mutate: ({ schoolSlug, exceptionUuids }) =>
            sendUntilFailure(exceptionUuids, (exceptionUuid) =>
                api.del(
                    schoolsApiPaths.membershipInstructorAvailabilityDateException.format(
                        { schoolSlug, instructorUuid, exceptionUuid },
                    ),
                ),
            ),
        isSuccess: responseSucceeded,
        failure: async ({ result }) => ({
            success: false,
            message: await parseApiErrorMessage(
                result,
                DELETE_DATE_EXCEPTION_ERROR_MESSAGE,
            ),
        }),
        revalidate: ({ input }) =>
            getInstructorAvailabilityPaths(input.schoolSlug, instructorUuid),
        success: ({ input }) => ({
            success: true,
            message:
                input.exceptionUuids.length > 1
                    ? 'Zakres niedostępności został usunięty.'
                    : 'Wyjątek dostępności został usunięty.',
        }),
        errorMessage: DELETE_DATE_EXCEPTION_ERROR_MESSAGE,
        logLabel: 'deleteInstructorAvailabilityDateExceptionAction',
    })(previousState, formData);

const previewAvailabilityChange = async (
    formData: FormData,
    getEndpoint: (schoolSlug: string) => string,
    logLabel: string,
): Promise<AvailabilityPreviewState> => {
    const validation = getDateExceptionsAvailabilityInput(formData);
    if (!validation.success) {
        return {
            success: false,
            message: validation.message ?? 'Nieprawidłowy zakres dostępności.',
        };
    }

    const { schoolSlug, payload } = validation.data;

    try {
        const response = await api.post(getEndpoint(schoolSlug), payload);

        if (!response.ok) {
            return {
                success: false,
                message: await parseApiErrorMessage(
                    response,
                    AVAILABILITY_PREVIEW_ERROR_MESSAGE,
                ),
            };
        }

        const parsed = rawAvailabilityChangePreviewSchema.safeParse(
            await response.json(),
        );
        if (!parsed.success) {
            console.error(
                `[${logLabel}] Invalid preview response:`,
                parsed.error,
            );
            return {
                success: false,
                message: AVAILABILITY_PREVIEW_ERROR_MESSAGE,
            };
        }

        return { success: true, preview: parsed.data };
    } catch (error) {
        console.error(`[${logLabel}] API error:`, error);
        return {
            success: false,
            message: AVAILABILITY_PREVIEW_ERROR_MESSAGE,
        };
    }
};

export const previewInstructorAvailabilityDateExceptionsAction = async (
    instructorUuid: string,
    formData: FormData,
): Promise<AvailabilityPreviewState> =>
    previewAvailabilityChange(
        formData,
        (schoolSlug) =>
            schoolsApiPaths.membershipInstructorAvailabilityPreview.format({
                schoolSlug,
                instructorUuid,
            }),
        'previewInstructorAvailabilityDateExceptionsAction',
    );

const updateSchoolAvailabilityMutation = createAvailabilityAction({
    parse: getWeeklyAvailabilityInput,
    getEndpoint: (schoolSlug) =>
        schoolsApiPaths.membershipAvailability.format({ schoolSlug }),
    successMessage: 'Dostępność szkoły została zapisana.',
    fallbackErrorMessage: 'Nie udało się zapisać dostępności szkoły.',
    logLabel: 'updateSchoolAvailabilityAction',
});

const updateSchoolAvailabilityDateExceptionsMutation = createAvailabilityAction(
    {
        parse: getDateExceptionsAvailabilityInput,
        getEndpoint: (schoolSlug) =>
            schoolsApiPaths.membershipAvailability.format({ schoolSlug }),
        successMessage: 'Wyjątki dostępności szkoły zostały zapisane.',
        fallbackErrorMessage:
            'Nie udało się zapisać wyjątków dostępności szkoły.',
        logLabel: 'updateSchoolAvailabilityDateExceptionsAction',
    },
);

export const updateMyAvailabilityAction = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> => updateMyAvailabilityMutation(previousState, formData);

export const updateSchoolAvailabilityAction = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> =>
    updateSchoolAvailabilityMutation(previousState, formData);

export const updateSchoolAvailabilityDateExceptionsAction = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> =>
    updateSchoolAvailabilityDateExceptionsMutation(previousState, formData);

export const previewMyAvailabilityDateExceptionsAction = async (
    formData: FormData,
): Promise<AvailabilityPreviewState> =>
    previewAvailabilityChange(
        formData,
        (schoolSlug) =>
            schoolsApiPaths.membershipOwnAvailabilityPreview.format({
                schoolSlug,
            }),
        'previewMyAvailabilityDateExceptionsAction',
    );
