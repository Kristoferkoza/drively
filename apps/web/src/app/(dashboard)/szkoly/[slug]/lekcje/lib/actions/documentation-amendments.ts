'use server';

import { z } from 'zod';

import { runMutationAction } from '@/lib/actions';
import { parseApiErrorMessageFromUnknown } from '@/lib/api-errors';
import {
    lessonEntryAmendmentCreatePayloadSchema,
    lessonEntryAmendmentResolutionPayloadSchema,
    type LessonEntryAmendment,
} from '@/lib/lesson/schemas/documentation-amendments';
import type { MutationResult } from '@/server/read-mutation';

import {
    approveSchoolLessonDocumentationAmendment,
    rejectSchoolLessonDocumentationAmendment,
    requestSchoolLessonDocumentationAmendment,
} from '../../../lib/api/lesson-documentation';
import { lessonDocumentationActionSchema } from '../schemas';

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

const lessonEntryAmendmentCreateActionSchema =
    lessonDocumentationActionSchema.extend({
        payload: lessonEntryAmendmentCreatePayloadSchema,
    });

const lessonEntryAmendmentResolutionActionSchema =
    lessonDocumentationActionSchema.extend({
        amendmentUuid: z.uuid(),
        payload: lessonEntryAmendmentResolutionPayloadSchema.optional(),
    });

// The three amendment writes differ only in the call they make and its wording.
const runAmendmentMutation = (
    logLabel: string,
    mutate: () => Promise<MutationResult<'amendment', LessonEntryAmendment>>,
    {
        failureMessage,
        successMessage,
    }: { failureMessage: string; successMessage: string },
) =>
    runMutationAction<
        MutationResult<'amendment', LessonEntryAmendment>,
        LessonEntryAmendmentMutationResult
    >({
        logLabel,
        mutate,
        isSuccess: (result) => Boolean(result.amendment),
        failure: (result) => ({
            success: false,
            message: result.errorMessage ?? failureMessage,
        }),
        success: (result) => ({
            success: true,
            message: successMessage,
            data: result.amendment as LessonEntryAmendment,
        }),
        catchError: async (error) => ({
            success: false,
            message: await parseApiErrorMessageFromUnknown(
                error,
                failureMessage,
            ),
        }),
    });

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

    const { schoolSlug, lessonUuid, payload } = parsed.data;
    return runAmendmentMutation(
        'requestLessonDocumentationAmendmentAction',
        () =>
            requestSchoolLessonDocumentationAmendment(
                schoolSlug,
                lessonUuid,
                payload,
            ),
        {
            failureMessage:
                'Nie udało się zgłosić korekty dokumentacji. Spróbuj ponownie za chwilę.',
            successMessage: 'Korekta wpisu oficjalnego została zgłoszona.',
        },
    );
}

export async function approveLessonDocumentationAmendmentAction(
    input: unknown,
): Promise<LessonEntryAmendmentMutationResult> {
    const parsed = lessonEntryAmendmentResolutionActionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message:
                'Nie udało się zatwierdzić korekty. Odśwież stronę i spróbuj ponownie.',
        };
    }

    const { schoolSlug, lessonUuid, amendmentUuid, payload } = parsed.data;
    return runAmendmentMutation(
        'approveLessonDocumentationAmendmentAction',
        () =>
            approveSchoolLessonDocumentationAmendment(
                schoolSlug,
                lessonUuid,
                amendmentUuid,
                payload ?? {},
            ),
        {
            failureMessage:
                'Nie udało się zatwierdzić korekty dokumentacji. Spróbuj ponownie za chwilę.',
            successMessage: 'Korekta wpisu oficjalnego została zatwierdzona.',
        },
    );
}

export async function rejectLessonDocumentationAmendmentAction(
    input: unknown,
): Promise<LessonEntryAmendmentMutationResult> {
    const parsed = lessonEntryAmendmentResolutionActionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message:
                'Nie udało się odrzucić korekty. Odśwież stronę i spróbuj ponownie.',
        };
    }

    const { schoolSlug, lessonUuid, amendmentUuid, payload } = parsed.data;
    return runAmendmentMutation(
        'rejectLessonDocumentationAmendmentAction',
        () =>
            rejectSchoolLessonDocumentationAmendment(
                schoolSlug,
                lessonUuid,
                amendmentUuid,
                payload ?? {},
            ),
        {
            failureMessage:
                'Nie udało się odrzucić korekty dokumentacji. Spróbuj ponownie za chwilę.',
            successMessage: 'Korekta wpisu oficjalnego została odrzucona.',
        },
    );
}
