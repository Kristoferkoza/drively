'use server';

import { z } from 'zod';

import { createMutationAction, responseSucceeded } from '@/lib/actions';
import { parseApiErrorMessage, parseApiErrorResponse } from '@/lib/api-errors';
import {
    rawAvailabilityChangePreviewSchema,
    type AvailabilityPreviewResult,
} from '@/lib/availability';
import { getStringValue } from '@/lib/forms/form-data';
import { toValidationResult } from '@/lib/forms/to-validation-result';
import {
    PREFERRED_LESSON_DURATION_CHOICES_LABEL,
    isPreferredLessonDurationMinutes,
    type PreferredLessonDurationMinutes,
} from '@/lib/lesson/preferred-lesson-duration';
import { schoolRoutes } from '@/lib/routes/schools';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/form-state';

import {
    createAvailabilityAction,
    createDateExceptionsAction,
    deleteDateExceptionsAction,
} from './availability-action-factory';
import {
    getDateExceptionsAvailabilityInput,
    getWeeklyAvailabilityInput,
} from './availability-payload';
import { getAvailabilityPaths } from './availability-revalidation';

const AVAILABILITY_PREVIEW_ERROR_MESSAGE =
    'Nie udało się przygotować podglądu zmiany dostępności.';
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

const instructorPreferredLessonDurationInputSchema = z.object({
    schoolSlug: z
        .string()
        .min(1, { error: 'Nie udało się rozpoznać szkoły jazdy.' }),
    instructorUuid: z.string().transform((value) => value || undefined),
    // Through Number, not z.coerce, so a non-number gets the same Polish refusal.
    preferredLessonDurationMinutes: z
        .string()
        .transform(Number)
        .pipe(
            z.custom<PreferredLessonDurationMinutes>(
                isPreferredLessonDurationMinutes,
                {
                    error: `Wybierz preferowaną długość zajęć: ${PREFERRED_LESSON_DURATION_CHOICES_LABEL}.`,
                },
            ),
        ),
});

const getInstructorPreferredLessonDurationInput = (formData: FormData) =>
    toValidationResult(
        instructorPreferredLessonDurationInputSchema.safeParse({
            schoolSlug: getStringValue(formData, 'schoolSlug'),
            instructorUuid: getStringValue(formData, 'instructorUuid'),
            preferredLessonDurationMinutes: getStringValue(
                formData,
                'preferredLessonDurationMinutes',
            ),
        }),
        INSTRUCTOR_PREFERENCES_ERROR_MESSAGE,
    );

const updateMyAvailabilityMutation = createAvailabilityAction({
    parse: getWeeklyAvailabilityInput,
    getEndpoint: (schoolSlug) =>
        schoolsApiPaths.membershipOwnAvailability.format({ schoolSlug }),
    successMessage: 'Dostępność instruktora została zapisana.',
    fallbackErrorMessage: 'Nie udało się zapisać dostępności instruktora.',
    logLabel: 'updateMyAvailabilityAction',
});

export const updateInstructorPreferredLessonDurationAction =
    createMutationAction({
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

export const createMyAvailabilityDateExceptionsAction =
    createDateExceptionsAction({
        getEndpoint: (schoolSlug) =>
            schoolsApiPaths.membershipOwnAvailabilityDateExceptions.format({
                schoolSlug,
            }),
        getPaths: getAvailabilityPaths,
        logLabel: 'createMyAvailabilityDateExceptionsAction',
    });

export const deleteMyAvailabilityDateExceptionAction =
    deleteDateExceptionsAction({
        getEndpoint: (schoolSlug, exceptionUuid) =>
            schoolsApiPaths.membershipOwnAvailabilityDateException.format({
                schoolSlug,
                exceptionUuid,
            }),
        getPaths: getAvailabilityPaths,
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
    createDateExceptionsAction({
        getEndpoint: (schoolSlug) =>
            schoolsApiPaths.membershipInstructorAvailabilityDateExceptions.format(
                { schoolSlug, instructorUuid },
            ),
        getPaths: (schoolSlug) =>
            getInstructorAvailabilityPaths(schoolSlug, instructorUuid),
        logLabel: 'createInstructorAvailabilityDateExceptionsAction',
    })(previousState, formData);

export const deleteInstructorAvailabilityDateExceptionAction = async (
    instructorUuid: string,
    previousState: FormState,
    formData: FormData,
): Promise<FormState> =>
    deleteDateExceptionsAction({
        getEndpoint: (schoolSlug, exceptionUuid) =>
            schoolsApiPaths.membershipInstructorAvailabilityDateException.format(
                { schoolSlug, instructorUuid, exceptionUuid },
            ),
        getPaths: (schoolSlug) =>
            getInstructorAvailabilityPaths(schoolSlug, instructorUuid),
        logLabel: 'deleteInstructorAvailabilityDateExceptionAction',
    })(previousState, formData);

const previewAvailabilityChange = async (
    formData: FormData,
    getEndpoint: (schoolSlug: string) => string,
    logLabel: string,
): Promise<AvailabilityPreviewResult> => {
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
            const { message, codes } = await parseApiErrorResponse(
                response,
                AVAILABILITY_PREVIEW_ERROR_MESSAGE,
            );
            return { success: false, message, codes };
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
): Promise<AvailabilityPreviewResult> =>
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
): Promise<AvailabilityPreviewResult> =>
    previewAvailabilityChange(
        formData,
        (schoolSlug) =>
            schoolsApiPaths.membershipOwnAvailabilityPreview.format({
                schoolSlug,
            }),
        'previewMyAvailabilityDateExceptionsAction',
    );
