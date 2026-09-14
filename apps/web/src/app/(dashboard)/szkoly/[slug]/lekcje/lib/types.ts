import type { LessonDocumentation } from '@/lib/lesson/schemas/documentation';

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
