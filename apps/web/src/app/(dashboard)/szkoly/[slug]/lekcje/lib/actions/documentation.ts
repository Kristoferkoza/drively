'use server';

import { runMutationAction } from '@/lib/actions';
import { parseApiErrorMessageFromUnknown } from '@/lib/api-errors';
import {
    lessonDocumentationUpdatePayloadSchema,
    type LessonDocumentation,
} from '@/lib/lesson/schemas/documentation';
import type { MutationResult } from '@/server/read-mutation';

import {
    confirmSchoolLessonDocumentationStudentSignature,
    getSchoolLessonDocumentation,
    lockSchoolLessonDocumentation,
    signSchoolLessonDocumentationAsInstructor,
    updateSchoolLessonDocumentation,
} from '../../../lib/api/lesson-documentation';
import { lessonDocumentationActionSchema } from '../schemas';
import type {
    LessonDocumentationActionResult,
    LessonDocumentationMutationResult,
} from '../types';

const lessonDocumentationUpdateActionSchema =
    lessonDocumentationActionSchema.extend({
        payload: lessonDocumentationUpdatePayloadSchema,
    });

// The four documentation writes differ only in the call they make and its wording.
const runDocumentationMutation = (
    logLabel: string,
    mutate: () => Promise<MutationResult<'documentation', LessonDocumentation>>,
    {
        failureMessage,
        successMessage,
    }: { failureMessage: string; successMessage: string },
) =>
    runMutationAction<
        MutationResult<'documentation', LessonDocumentation>,
        LessonDocumentationMutationResult
    >({
        logLabel,
        mutate,
        isSuccess: (result) => Boolean(result.documentation),
        failure: (result) => ({
            success: false,
            message: result.errorMessage ?? failureMessage,
        }),
        success: (result) => ({
            success: true,
            message: successMessage,
            data: result.documentation as LessonDocumentation,
        }),
        catchError: async (error) => ({
            success: false,
            message: await parseApiErrorMessageFromUnknown(
                error,
                failureMessage,
            ),
        }),
    });

export async function getLessonDocumentationAction(
    input: unknown,
): Promise<LessonDocumentationActionResult> {
    const parsed = lessonDocumentationActionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message:
                'Nie znaleziono tej lekcji. Odśwież stronę i spróbuj ponownie.',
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
            message:
                'Nie udało się pobrać dokumentacji lekcji. Spróbuj ponownie za chwilę.',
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

    const { schoolSlug, lessonUuid, payload } = parsed.data;
    return runDocumentationMutation(
        'updateLessonDocumentationAction',
        () => updateSchoolLessonDocumentation(schoolSlug, lessonUuid, payload),
        {
            failureMessage:
                'Nie udało się zapisać dokumentacji lekcji. Spróbuj ponownie za chwilę.',
            successMessage: 'Dokumentacja jazdy została zapisana.',
        },
    );
}

export async function signLessonDocumentationAsInstructorAction(
    input: unknown,
): Promise<LessonDocumentationMutationResult> {
    const parsed = lessonDocumentationActionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message:
                'Nie udało się podpisać wpisu. Odśwież stronę i spróbuj ponownie.',
        };
    }

    const { schoolSlug, lessonUuid } = parsed.data;
    return runDocumentationMutation(
        'signLessonDocumentationAsInstructorAction',
        () =>
            signSchoolLessonDocumentationAsInstructor(schoolSlug, lessonUuid, {
                signatureMethod: 'session_confirmation',
            }),
        {
            failureMessage:
                'Nie udało się podpisać wpisu jako instruktor. Spróbuj ponownie za chwilę.',
            successMessage:
                'Wpis oficjalny został podpisany przez instruktora.',
        },
    );
}

export async function confirmLessonDocumentationStudentSignatureAction(
    input: unknown,
): Promise<LessonDocumentationMutationResult> {
    const parsed = lessonDocumentationActionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message:
                'Nie udało się potwierdzić podpisu kursanta. Odśwież stronę i spróbuj ponownie.',
        };
    }

    const { schoolSlug, lessonUuid } = parsed.data;
    return runDocumentationMutation(
        'confirmLessonDocumentationStudentSignatureAction',
        () =>
            confirmSchoolLessonDocumentationStudentSignature(
                schoolSlug,
                lessonUuid,
                { signatureMethod: 'paper' },
            ),
        {
            failureMessage:
                'Nie udało się potwierdzić podpisu kursanta. Spróbuj ponownie za chwilę.',
            successMessage: 'Podpis kursanta został potwierdzony.',
        },
    );
}

export async function lockLessonDocumentationAction(
    input: unknown,
): Promise<LessonDocumentationMutationResult> {
    const parsed = lessonDocumentationActionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message:
                'Nie znaleziono tej lekcji. Odśwież stronę i spróbuj ponownie.',
        };
    }

    const { schoolSlug, lessonUuid } = parsed.data;
    return runDocumentationMutation(
        'lockLessonDocumentationAction',
        () => lockSchoolLessonDocumentation(schoolSlug, lessonUuid),
        {
            failureMessage:
                'Nie udało się zablokować wpisu oficjalnego. Spróbuj ponownie za chwilę.',
            successMessage: 'Wpis oficjalny został zablokowany.',
        },
    );
}
