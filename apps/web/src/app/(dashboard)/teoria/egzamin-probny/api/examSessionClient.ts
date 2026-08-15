import { examSessionPayloadSchema } from '@/app/(dashboard)/teoria/lib/exam-session.schemas';
import type {
    ExamAnswerKey,
    ExamSessionPayload,
} from '@/app/(dashboard)/teoria/lib/exam-session.types';
import { parseApiErrorMessage } from '@/lib/api-errors';

interface SubmitExamAnswerParams {
    sessionId: string;
    questionId: string;
    selectedAnswer: ExamAnswerKey | null;
}

export interface ExamSessionApiClient {
    createExamSession: (
        licenseCategoryCode: string,
    ) => Promise<ExamSessionPayload>;
    getExamSession: (sessionId: string) => Promise<ExamSessionPayload>;
    submitExamAnswer: (
        params: SubmitExamAnswerParams,
    ) => Promise<ExamSessionPayload>;
}

const readExamSessionResponse = async (
    response: Response,
    fallbackErrorMessage: string,
): Promise<ExamSessionPayload> => {
    if (!response.ok) {
        throw new Error(
            await parseApiErrorMessage(response, fallbackErrorMessage),
        );
    }

    const parsed = examSessionPayloadSchema.safeParse(await response.json());
    if (!parsed.success) {
        // A ZodError reaching the screen would put a stack trace where a person
        // in the middle of an exam needs a sentence, so the reason is logged for
        // whoever debugs it and the reader gets the same message every other
        // failure on this path produces.
        console.error('Nieoczekiwany kształt sesji egzaminu', parsed.error);
        throw new Error(fallbackErrorMessage);
    }

    return parsed.data;
};

const postJson = (url: string, body?: unknown) =>
    fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

/**
 * The same three requests against a different base path.
 *
 * A signed-in learner and a guest run the identical exam; only the route that
 * authorises them and the sentence shown when starting fails differ. Two
 * hand-written clients drifted apart in exactly that sentence and nowhere else.
 */
const createExamSessionClient = ({
    basePath,
    createFailureMessage,
    restoreFailureMessage,
}: {
    basePath: string;
    createFailureMessage: string;
    restoreFailureMessage: string;
}): ExamSessionApiClient => ({
    createExamSession: async (licenseCategoryCode: string) =>
        readExamSessionResponse(
            await postJson(basePath, { licenseCategory: licenseCategoryCode }),
            createFailureMessage,
        ),

    getExamSession: async (sessionId: string) =>
        readExamSessionResponse(
            await fetch(`${basePath}/${sessionId}`),
            restoreFailureMessage,
        ),

    submitExamAnswer: async ({
        sessionId,
        questionId,
        selectedAnswer,
    }: SubmitExamAnswerParams) =>
        readExamSessionResponse(
            await postJson(`${basePath}/${sessionId}/answer`, {
                questionId,
                selectedAnswer,
            }),
            'Nie udało się zapisać odpowiedzi.',
        ),
});

export const authenticatedExamSessionClient = createExamSessionClient({
    basePath: '/api/theory/exam-session',
    createFailureMessage: 'Nie udało się utworzyć sesji.',
    restoreFailureMessage: 'Nie udało się przywrócić sesji.',
});

export const publicExamSessionClient = createExamSessionClient({
    basePath: '/api/public/theory/exam-session',
    createFailureMessage:
        'Nie udało się rozpocząć darmowego egzaminu próbnego.',
    restoreFailureMessage:
        'Nie udało się przywrócić darmowego egzaminu próbnego.',
});
