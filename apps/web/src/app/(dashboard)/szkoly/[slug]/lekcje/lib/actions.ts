'use server';

import { z } from 'zod';

import { runMutationAction } from '@/lib/actions';
import { parseApiErrorMessageFromUnknown } from '@/lib/api-errors';
import type { SchoolAvailability } from '@/lib/availability';
import { getIsoDateRange, getIsoWeekday } from '@/lib/lesson/available-slots';
import type { LessonAvailableSlotsResponse } from '@/lib/lesson/schemas';
import {
    lessonDocumentationUpdatePayloadSchema,
    lessonEntryAmendmentCreatePayloadSchema,
    lessonEntryAmendmentResolutionPayloadSchema,
    lessonOfficialEntrySignaturePayloadSchema,
    type LessonDocumentation,
    type LessonEntryAmendment,
} from '@/lib/lesson/schemas/documentation';
import { schoolSlugSchema } from '@/lib/schemas/transforms';
import type { MutationResult } from '@/server/read-mutation';

import {
    approveSchoolLessonDocumentationAmendment,
    confirmSchoolLessonDocumentationStudentSignature,
    getSchoolAvailability,
    getSchoolLessonAvailableSlots,
    getSchoolLessonDocumentation,
    lockSchoolLessonDocumentation,
    rejectSchoolLessonDocumentationAmendment,
    requestSchoolLessonDocumentationAmendment,
    signSchoolLessonDocumentationAsInstructor,
    updateSchoolLessonDocumentation,
} from '../../lib/api';
import type {
    LessonDocumentationActionResult,
    LessonDocumentationMutationResult,
} from './types';

const lessonAvailableSlotsActionSchema = z
    .object({
        schoolSlug: schoolSlugSchema,
        instructorUuid: z.uuid(),
        lessonDate: z.iso.date(),
        dateTo: z.iso.date().optional(),
        durationMinutes: z.coerce.number().int().min(30).max(240),
        vehicleUuid: z.uuid().optional(),
        enrollmentUuid: z.uuid().optional(),
        drivingHourBalanceUuid: z.uuid().optional(),
    })
    .superRefine((input, ctx) => {
        if (input.enrollmentUuid && input.drivingHourBalanceUuid) {
            ctx.addIssue({
                code: 'custom',
                message: 'Wybierz kurs albo saldo godzin.',
                path: ['enrollmentUuid'],
            });
        }

        const dateTo = input.dateTo ?? input.lessonDate;
        const dates = getIsoDateRange(input.lessonDate, dateTo);

        if (dates.length === 0) {
            ctx.addIssue({
                code: 'custom',
                message: 'Nieprawidłowy zakres dat.',
                path: ['dateTo'],
            });
            return;
        }

        if (dates.length > 14) {
            ctx.addIssue({
                code: 'custom',
                message:
                    'Zakres wolnych terminów może mieć maksymalnie 14 dni.',
                path: ['dateTo'],
            });
        }
    });

interface LessonAvailableSlotsActionSuccess {
    success: true;
    data: LessonAvailableSlotsResponse;
}

interface LessonAvailableSlotsActionFailure {
    success: false;
    message: string;
}

type LessonAvailableSlotsActionResult =
    LessonAvailableSlotsActionSuccess | LessonAvailableSlotsActionFailure;

interface LessonEntryAmendmentMutationSuccess {
    success: true;
    message: string;
    data: LessonEntryAmendment;
}

interface LessonEntryAmendmentMutationFailure {
    success: false;
    message: string;
}

type LessonEntryAmendmentMutationResult =
    LessonEntryAmendmentMutationSuccess | LessonEntryAmendmentMutationFailure;

const lessonDocumentationActionSchema = z.object({
    schoolSlug: schoolSlugSchema,
    lessonUuid: z.uuid(),
});

const lessonDocumentationUpdateActionSchema =
    lessonDocumentationActionSchema.extend({
        payload: lessonDocumentationUpdatePayloadSchema,
    });

const lessonDocumentationSignatureActionSchema =
    lessonDocumentationActionSchema.extend({
        payload: lessonOfficialEntrySignaturePayloadSchema.optional(),
    });

const lessonEntryAmendmentCreateActionSchema =
    lessonDocumentationActionSchema.extend({
        payload: lessonEntryAmendmentCreatePayloadSchema,
    });

const lessonEntryAmendmentResolutionActionSchema =
    lessonDocumentationActionSchema.extend({
        amendmentUuid: z.uuid(),
        payload: lessonEntryAmendmentResolutionPayloadSchema.optional(),
    });

const buildEmptySlotsResponse = (
    input: z.output<typeof lessonAvailableSlotsActionSchema>,
): LessonAvailableSlotsResponse => {
    const dateTo = input.dateTo ?? input.lessonDate;

    return {
        instructorUuid: input.instructorUuid,
        vehicleUuid: input.vehicleUuid ?? null,
        enrollmentUuid: input.enrollmentUuid ?? null,
        drivingHourBalanceUuid: input.drivingHourBalanceUuid ?? null,
        dateFrom: input.lessonDate,
        dateTo,
        durationMinutes: input.durationMinutes,
        stepMinutes: 30,
        days: getIsoDateRange(input.lessonDate, dateTo).map((date) => ({
            date,
            weekday: getIsoWeekday(date),
            slots: [],
        })),
    };
};

export async function getLessonAvailableSlotsAction(
    input: unknown,
): Promise<LessonAvailableSlotsActionResult> {
    const parsed = lessonAvailableSlotsActionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message: 'Wybierz instruktora, datę i długość jazdy.',
        };
    }

    try {
        const slots = await getSchoolLessonAvailableSlots(
            parsed.data.schoolSlug,
            {
                instructorUuid: parsed.data.instructorUuid,
                dateFrom: parsed.data.lessonDate,
                dateTo: parsed.data.dateTo ?? parsed.data.lessonDate,
                durationMinutes: parsed.data.durationMinutes,
                stepMinutes: 30,
                vehicleUuid: parsed.data.vehicleUuid,
                enrollmentUuid: parsed.data.enrollmentUuid,
                drivingHourBalanceUuid: parsed.data.drivingHourBalanceUuid,
            },
        );

        return {
            success: true,
            data: slots ?? buildEmptySlotsResponse(parsed.data),
        };
    } catch (error) {
        console.error('getLessonAvailableSlotsAction failed', error);

        return {
            success: false,
            message: 'Nie udało się pobrać wolnych terminów.',
        };
    }
}

export async function getSchoolHoursAction(
    schoolSlug: string,
): Promise<SchoolAvailability | null> {
    if (!schoolSlugSchema.safeParse(schoolSlug).success) {
        return null;
    }

    try {
        return await getSchoolAvailability(schoolSlug);
    } catch (error) {
        // Advisory only - never block the form on a failed hours fetch.
        console.error('getSchoolHoursAction failed', error);
        return null;
    }
}

export async function getLessonDocumentationAction(
    input: unknown,
): Promise<LessonDocumentationActionResult> {
    const parsed = lessonDocumentationActionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message: 'Nieprawidłowy identyfikator lekcji.',
        };
    }

    try {
        const documentation = await getSchoolLessonDocumentation(
            parsed.data.schoolSlug,
            parsed.data.lessonUuid,
        );

        if (!documentation) {
            return {
                success: false,
                message: [
                    'Nie masz dostępu do dokumentacji tej lekcji',
                    'albo wpis nie istnieje.',
                ].join(' '),
            };
        }

        return { success: true, data: documentation };
    } catch (error) {
        console.error('getLessonDocumentationAction failed', error);

        return {
            success: false,
            message: 'Nie udało się pobrać dokumentacji lekcji.',
        };
    }
}

export async function requestLessonDocumentationAmendmentAction(
    input: unknown,
): Promise<LessonEntryAmendmentMutationResult> {
    const parsed = lessonEntryAmendmentCreateActionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message: 'Uzupełnij poprawnie dane korekty.',
        };
    }

    return runMutationAction<
        MutationResult<'amendment', LessonEntryAmendment>,
        LessonEntryAmendmentMutationResult
    >({
        logLabel: 'requestLessonDocumentationAmendmentAction',
        mutate: () =>
            requestSchoolLessonDocumentationAmendment(
                parsed.data.schoolSlug,
                parsed.data.lessonUuid,
                parsed.data.payload,
            ),
        isSuccess: (result) => Boolean(result.amendment),
        failure: (result) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się zgłosić korekty dokumentacji.',
        }),
        success: (result) => ({
            success: true,
            message: 'Korekta wpisu oficjalnego została zgłoszona.',
            data: result.amendment as LessonEntryAmendment,
        }),
        catchError: async (error) => ({
            success: false,
            message: await parseApiErrorMessageFromUnknown(
                error,
                'Nie udało się zgłosić korekty dokumentacji.',
            ),
        }),
    });
}

export async function approveLessonDocumentationAmendmentAction(
    input: unknown,
): Promise<LessonEntryAmendmentMutationResult> {
    const parsed = lessonEntryAmendmentResolutionActionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message: 'Nieprawidłowe dane zatwierdzenia korekty.',
        };
    }

    return runMutationAction<
        MutationResult<'amendment', LessonEntryAmendment>,
        LessonEntryAmendmentMutationResult
    >({
        logLabel: 'approveLessonDocumentationAmendmentAction',
        mutate: () =>
            approveSchoolLessonDocumentationAmendment(
                parsed.data.schoolSlug,
                parsed.data.lessonUuid,
                parsed.data.amendmentUuid,
                parsed.data.payload ?? {},
            ),
        isSuccess: (result) => Boolean(result.amendment),
        failure: (result) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się zatwierdzić korekty dokumentacji.',
        }),
        success: (result) => ({
            success: true,
            message: 'Korekta wpisu oficjalnego została zatwierdzona.',
            data: result.amendment as LessonEntryAmendment,
        }),
        catchError: async (error) => ({
            success: false,
            message: await parseApiErrorMessageFromUnknown(
                error,
                'Nie udało się zatwierdzić korekty dokumentacji.',
            ),
        }),
    });
}

export async function rejectLessonDocumentationAmendmentAction(
    input: unknown,
): Promise<LessonEntryAmendmentMutationResult> {
    const parsed = lessonEntryAmendmentResolutionActionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message: 'Nieprawidłowe dane odrzucenia korekty.',
        };
    }

    return runMutationAction<
        MutationResult<'amendment', LessonEntryAmendment>,
        LessonEntryAmendmentMutationResult
    >({
        logLabel: 'rejectLessonDocumentationAmendmentAction',
        mutate: () =>
            rejectSchoolLessonDocumentationAmendment(
                parsed.data.schoolSlug,
                parsed.data.lessonUuid,
                parsed.data.amendmentUuid,
                parsed.data.payload ?? {},
            ),
        isSuccess: (result) => Boolean(result.amendment),
        failure: (result) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się odrzucić korekty dokumentacji.',
        }),
        success: (result) => ({
            success: true,
            message: 'Korekta wpisu oficjalnego została odrzucona.',
            data: result.amendment as LessonEntryAmendment,
        }),
        catchError: async (error) => ({
            success: false,
            message: await parseApiErrorMessageFromUnknown(
                error,
                'Nie udało się odrzucić korekty dokumentacji.',
            ),
        }),
    });
}

export async function updateLessonDocumentationAction(
    input: unknown,
): Promise<LessonDocumentationMutationResult> {
    const parsed = lessonDocumentationUpdateActionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message: 'Uzupełnij poprawnie dokumentację lekcji.',
        };
    }

    return runMutationAction<
        MutationResult<'documentation', LessonDocumentation>,
        LessonDocumentationMutationResult
    >({
        logLabel: 'updateLessonDocumentationAction',
        mutate: () =>
            updateSchoolLessonDocumentation(
                parsed.data.schoolSlug,
                parsed.data.lessonUuid,
                parsed.data.payload,
            ),
        isSuccess: (result) => Boolean(result.documentation),
        failure: (result) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się zapisać dokumentacji lekcji.',
        }),
        success: (result) => ({
            success: true,
            message: 'Dokumentacja lekcji została zapisana.',
            data: result.documentation as LessonDocumentation,
        }),
        catchError: async (error) => ({
            success: false,
            message: await parseApiErrorMessageFromUnknown(
                error,
                'Nie udało się zapisać dokumentacji lekcji.',
            ),
        }),
    });
}

export async function signLessonDocumentationAsInstructorAction(
    input: unknown,
): Promise<LessonDocumentationMutationResult> {
    const parsed = lessonDocumentationSignatureActionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message: 'Nieprawidłowe dane podpisu wpisu oficjalnego.',
        };
    }

    return runMutationAction<
        MutationResult<'documentation', LessonDocumentation>,
        LessonDocumentationMutationResult
    >({
        logLabel: 'signLessonDocumentationAsInstructorAction',
        mutate: () =>
            signSchoolLessonDocumentationAsInstructor(
                parsed.data.schoolSlug,
                parsed.data.lessonUuid,
                parsed.data.payload ?? {
                    signatureMethod: 'session_confirmation',
                },
            ),
        isSuccess: (result) => Boolean(result.documentation),
        failure: (result) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się podpisać wpisu jako instruktor.',
        }),
        success: (result) => ({
            success: true,
            message: 'Wpis oficjalny został podpisany przez instruktora.',
            data: result.documentation as LessonDocumentation,
        }),
        catchError: async (error) => ({
            success: false,
            message: await parseApiErrorMessageFromUnknown(
                error,
                'Nie udało się podpisać wpisu jako instruktor.',
            ),
        }),
    });
}

export async function confirmLessonDocumentationStudentSignatureAction(
    input: unknown,
): Promise<LessonDocumentationMutationResult> {
    const parsed = lessonDocumentationSignatureActionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message: 'Nieprawidłowe dane potwierdzenia podpisu kursanta.',
        };
    }

    return runMutationAction<
        MutationResult<'documentation', LessonDocumentation>,
        LessonDocumentationMutationResult
    >({
        logLabel: 'confirmLessonDocumentationStudentSignatureAction',
        mutate: () =>
            confirmSchoolLessonDocumentationStudentSignature(
                parsed.data.schoolSlug,
                parsed.data.lessonUuid,
                parsed.data.payload ?? { signatureMethod: 'paper' },
            ),
        isSuccess: (result) => Boolean(result.documentation),
        failure: (result) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się potwierdzić podpisu kursanta.',
        }),
        success: (result) => ({
            success: true,
            message: 'Podpis kursanta został potwierdzony.',
            data: result.documentation as LessonDocumentation,
        }),
        catchError: async (error) => ({
            success: false,
            message: await parseApiErrorMessageFromUnknown(
                error,
                'Nie udało się potwierdzić podpisu kursanta.',
            ),
        }),
    });
}

export async function lockLessonDocumentationAction(
    input: unknown,
): Promise<LessonDocumentationMutationResult> {
    const parsed = lessonDocumentationActionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message: 'Nieprawidłowy identyfikator lekcji.',
        };
    }

    return runMutationAction<
        MutationResult<'documentation', LessonDocumentation>,
        LessonDocumentationMutationResult
    >({
        logLabel: 'lockLessonDocumentationAction',
        mutate: () =>
            lockSchoolLessonDocumentation(
                parsed.data.schoolSlug,
                parsed.data.lessonUuid,
            ),
        isSuccess: (result) => Boolean(result.documentation),
        failure: (result) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się zablokować wpisu oficjalnego.',
        }),
        success: (result) => ({
            success: true,
            message: 'Wpis oficjalny został zablokowany.',
            data: result.documentation as LessonDocumentation,
        }),
        catchError: async (error) => ({
            success: false,
            message: await parseApiErrorMessageFromUnknown(
                error,
                'Nie udało się zablokować wpisu oficjalnego.',
            ),
        }),
    });
}
