'use server';

import { runMutationAction } from '@/lib/actions';
import { parseApiErrorMessageFromUnknown } from '@/lib/api-errors';
import {
    lessonDocumentationUpdatePayloadSchema,
    lessonOfficialEntrySignaturePayloadSchema,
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

const lessonDocumentationSignatureActionSchema =
    lessonDocumentationActionSchema.extend({
        payload: lessonOfficialEntrySignaturePayloadSchema.optional(),
    });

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
