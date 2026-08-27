'use server';

import { z } from 'zod';

import { parseApiErrorMessageFromUnknown } from '@/lib/api-errors';
import type { SchoolAvailability } from '@/lib/availability';
import { getIsoDateRange, getIsoWeekday } from '@/lib/lesson/available-slots';
import {
    lessonDocumentationUpdatePayloadSchema,
    lessonEntryAmendmentCreatePayloadSchema,
    lessonEntryAmendmentResolutionPayloadSchema,
    lessonOfficialEntrySignaturePayloadSchema,
    type LessonDocumentation,
    type LessonDocumentationAuditLogResponse,
    type LessonDocumentationExportPayload,
    type LessonEntryAmendment,
    type LessonEntryAmendmentListResponse,
} from '@/lib/lesson/documentation-schemas';
import type { LessonAvailableSlotsResponse } from '@/lib/lesson/schemas';
import { schoolSlugSchema } from '@/lib/schemas/transforms';
import { isForbidden } from '@/server';
import type { FormState } from '@/types/formState';

import {
    approveSchoolLessonDocumentationAmendment,
    confirmSchoolLessonDocumentationStudentSignature,
    getSchoolAvailability,
    getSchoolLessonAvailableSlots,
    getSchoolLessonDocumentation,
    getSchoolLessonDocumentationAmendments,
    getSchoolLessonDocumentationAuditLog,
    getSchoolLessonDocumentationExportPayload,
    lockSchoolLessonDocumentation,
    rejectSchoolLessonDocumentationAmendment,
    requestSchoolLessonDocumentationAmendment,
    signSchoolLessonDocumentationAsInstructor,
    updateSchoolLessonDocumentation,
} from '../../lib/api';
import type { LessonFormState } from './lesson-action-errors';
import {
    cancelLessonAction as cancelLesson,
    completeLessonAction as completeLesson,
    createLessonAction as createLesson,
    markLessonNoShowAction as markLessonNoShow,
    recordBackdatedLessonAction as recordBackdatedLesson,
    rescheduleLessonAction as rescheduleLesson,
} from './lesson-actions';

export async function createLessonAction(
    previousState: LessonFormState,
    formData: FormData,
): Promise<LessonFormState> {
    return createLesson(previousState, formData);
}

export async function recordBackdatedLessonAction(
    previousState: LessonFormState,
    formData: FormData,
): Promise<LessonFormState> {
    return recordBackdatedLesson(previousState, formData);
}

export async function rescheduleLessonAction(
    previousState: LessonFormState,
    formData: FormData,
): Promise<LessonFormState> {
    return rescheduleLesson(previousState, formData);
}

export async function cancelLessonAction(
    previousState: FormState,
    formData: FormData,
): Promise<FormState> {
    return cancelLesson(previousState, formData);
}

export async function completeLessonAction(
    schoolSlug: string,
    lessonUuid: string,
    completionNote = '',
): Promise<FormState> {
    return completeLesson(schoolSlug, lessonUuid, completionNote);
}

export async function markLessonNoShowAction(
    schoolSlug: string,
    lessonUuid: string,
    note = '',
): Promise<FormState> {
    return markLessonNoShow(schoolSlug, lessonUuid, note);
}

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

interface LessonDocumentationActionSuccess {
    success: true;
    data: LessonDocumentation;
}

interface LessonDocumentationActionFailure {
    success: false;
    message: string;
}

export type LessonDocumentationActionResult =
    LessonDocumentationActionSuccess | LessonDocumentationActionFailure;

interface LessonDocumentationMutationSuccess {
    success: true;
    message: string;
    data: LessonDocumentation;
}

interface LessonDocumentationMutationFailure {
    success: false;
    message: string;
}

export type LessonDocumentationMutationResult =
    LessonDocumentationMutationSuccess | LessonDocumentationMutationFailure;

interface LessonDocumentationAuditLogActionSuccess {
    success: true;
    data: LessonDocumentationAuditLogResponse;
}

interface LessonDocumentationAuditLogActionFailure {
    success: false;
    message: string;
}

export type LessonDocumentationAuditLogActionResult =
    | LessonDocumentationAuditLogActionSuccess
    | LessonDocumentationAuditLogActionFailure;

interface LessonDocumentationExportActionSuccess {
    success: true;
    data: LessonDocumentationExportPayload;
}

interface LessonDocumentationExportActionFailure {
    success: false;
    message: string;
}

export type LessonDocumentationExportActionResult =
    | LessonDocumentationExportActionSuccess
    | LessonDocumentationExportActionFailure;

interface LessonEntryAmendmentListActionSuccess {
    success: true;
    data: LessonEntryAmendmentListResponse;
}

interface LessonEntryAmendmentListActionFailure {
    success: false;
    message: string;
}

export type LessonEntryAmendmentListActionResult =
    | LessonEntryAmendmentListActionSuccess
    | LessonEntryAmendmentListActionFailure;

interface LessonEntryAmendmentMutationSuccess {
    success: true;
    message: string;
    data: LessonEntryAmendment;
}

interface LessonEntryAmendmentMutationFailure {
    success: false;
    message: string;
}

export type LessonEntryAmendmentMutationResult =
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

export async function getLessonDocumentationAuditLogAction(
    input: unknown,
): Promise<LessonDocumentationAuditLogActionResult> {
    const parsed = lessonDocumentationActionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message: 'Nieprawidłowy identyfikator lekcji.',
        };
    }

    try {
        const auditLog = await getSchoolLessonDocumentationAuditLog(
            parsed.data.schoolSlug,
            parsed.data.lessonUuid,
        );

        // Separate messages: a missing permission is not a missing record
        // (L26-DS-04, QA-WEB-015).
        if (isForbidden(auditLog)) {
            return {
                success: false,
                message:
                    'Nie masz uprawnień do przeglądania historii zmian tej dokumentacji. Poproś właściciela lub biuro o dostęp.',
            };
        }

        if (!auditLog) {
            return {
                success: false,
                message: 'Historia zmian dla tej dokumentacji nie istnieje.',
            };
        }

        return { success: true, data: auditLog };
    } catch (error) {
        console.error('getLessonDocumentationAuditLogAction failed', error);

        return {
            success: false,
            message: 'Nie udało się pobrać historii zmian dokumentacji.',
        };
    }
}

export async function getLessonDocumentationExportPayloadAction(
    input: unknown,
): Promise<LessonDocumentationExportActionResult> {
    const parsed = lessonDocumentationActionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message: 'Nieprawidłowy identyfikator lekcji.',
        };
    }

    try {
        const exportPayload = await getSchoolLessonDocumentationExportPayload(
            parsed.data.schoolSlug,
            parsed.data.lessonUuid,
        );

        // Separate messages: a missing permission is not a missing record
        // (L26-DS-04).
        if (isForbidden(exportPayload)) {
            return {
                success: false,
                message:
                    'Nie masz uprawnień do eksportu tej dokumentacji. Poproś właściciela lub biuro o dostęp.',
            };
        }

        if (!exportPayload) {
            return {
                success: false,
                message: 'Wpis dokumentacji dla tej lekcji nie istnieje.',
            };
        }

        return { success: true, data: exportPayload };
    } catch (error) {
        console.error(
            'getLessonDocumentationExportPayloadAction failed',
            error,
        );

        return {
            success: false,
            message: await parseApiErrorMessageFromUnknown(
                error,
                'Nie udało się przygotować eksportu dokumentacji.',
            ),
        };
    }
}

export async function getLessonDocumentationAmendmentsAction(
    input: unknown,
): Promise<LessonEntryAmendmentListActionResult> {
    const parsed = lessonDocumentationActionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message: 'Nieprawidłowy identyfikator lekcji.',
        };
    }

    try {
        const amendments = await getSchoolLessonDocumentationAmendments(
            parsed.data.schoolSlug,
            parsed.data.lessonUuid,
        );

        // Separate messages: a missing permission is not a missing record
        // (L26-DS-04, QA-WEB-015).
        if (isForbidden(amendments)) {
            return {
                success: false,
                message:
                    'Nie masz uprawnień do przeglądania korekt tej dokumentacji. Poproś właściciela lub biuro o dostęp.',
            };
        }

        if (!amendments) {
            return {
                success: false,
                message: 'Lista korekt dla tej dokumentacji nie istnieje.',
            };
        }

        return { success: true, data: amendments };
    } catch (error) {
        console.error('getLessonDocumentationAmendmentsAction failed', error);

        return {
            success: false,
            message: 'Nie udało się pobrać korekt dokumentacji.',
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

    try {
        const amendment = await requestSchoolLessonDocumentationAmendment(
            parsed.data.schoolSlug,
            parsed.data.lessonUuid,
            parsed.data.payload,
        );

        return {
            success: true,
            message: 'Korekta wpisu oficjalnego została zgłoszona.',
            data: amendment,
        };
    } catch (error) {
        console.error(
            'requestLessonDocumentationAmendmentAction failed',
            error,
        );

        return {
            success: false,
            message: await parseApiErrorMessageFromUnknown(
                error,
                'Nie udało się zgłosić korekty dokumentacji.',
            ),
        };
    }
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

    try {
        const amendment = await approveSchoolLessonDocumentationAmendment(
            parsed.data.schoolSlug,
            parsed.data.lessonUuid,
            parsed.data.amendmentUuid,
            parsed.data.payload ?? {},
        );

        return {
            success: true,
            message: 'Korekta wpisu oficjalnego została zatwierdzona.',
            data: amendment,
        };
    } catch (error) {
        console.error(
            'approveLessonDocumentationAmendmentAction failed',
            error,
        );

        return {
            success: false,
            message: await parseApiErrorMessageFromUnknown(
                error,
                'Nie udało się zatwierdzić korekty dokumentacji.',
            ),
        };
    }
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

    try {
        const amendment = await rejectSchoolLessonDocumentationAmendment(
            parsed.data.schoolSlug,
            parsed.data.lessonUuid,
            parsed.data.amendmentUuid,
            parsed.data.payload ?? {},
        );

        return {
            success: true,
            message: 'Korekta wpisu oficjalnego została odrzucona.',
            data: amendment,
        };
    } catch (error) {
        console.error('rejectLessonDocumentationAmendmentAction failed', error);

        return {
            success: false,
            message: await parseApiErrorMessageFromUnknown(
                error,
                'Nie udało się odrzucić korekty dokumentacji.',
            ),
        };
    }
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

    try {
        const documentation = await updateSchoolLessonDocumentation(
            parsed.data.schoolSlug,
            parsed.data.lessonUuid,
            parsed.data.payload,
        );

        return {
            success: true,
            message: 'Dokumentacja lekcji została zapisana.',
            data: documentation,
        };
    } catch (error) {
        console.error('updateLessonDocumentationAction failed', error);

        return {
            success: false,
            message: await parseApiErrorMessageFromUnknown(
                error,
                'Nie udało się zapisać dokumentacji lekcji.',
            ),
        };
    }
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

    try {
        const documentation = await signSchoolLessonDocumentationAsInstructor(
            parsed.data.schoolSlug,
            parsed.data.lessonUuid,
            parsed.data.payload ?? { signatureMethod: 'session_confirmation' },
        );

        return {
            success: true,
            message: 'Wpis oficjalny został podpisany przez instruktora.',
            data: documentation,
        };
    } catch (error) {
        console.error(
            'signLessonDocumentationAsInstructorAction failed',
            error,
        );

        return {
            success: false,
            message: await parseApiErrorMessageFromUnknown(
                error,
                'Nie udało się podpisać wpisu jako instruktor.',
            ),
        };
    }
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

    try {
        const documentation =
            await confirmSchoolLessonDocumentationStudentSignature(
                parsed.data.schoolSlug,
                parsed.data.lessonUuid,
                parsed.data.payload ?? { signatureMethod: 'paper' },
            );

        return {
            success: true,
            message: 'Podpis kursanta został potwierdzony.',
            data: documentation,
        };
    } catch (error) {
        console.error(
            'confirmLessonDocumentationStudentSignatureAction failed',
            error,
        );

        return {
            success: false,
            message: await parseApiErrorMessageFromUnknown(
                error,
                'Nie udało się potwierdzić podpisu kursanta.',
            ),
        };
    }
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

    try {
        const documentation = await lockSchoolLessonDocumentation(
            parsed.data.schoolSlug,
            parsed.data.lessonUuid,
        );

        return {
            success: true,
            message: 'Wpis oficjalny został zablokowany.',
            data: documentation,
        };
    } catch (error) {
        console.error('lockLessonDocumentationAction failed', error);

        return {
            success: false,
            message: await parseApiErrorMessageFromUnknown(
                error,
                'Nie udało się zablokować wpisu oficjalnego.',
            ),
        };
    }
}
