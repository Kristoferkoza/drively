import { examSessionPayloadSchema } from '@/app/(dashboard)/teoria/lib/exam-session.schemas';
import type {
    ExamAnswerKey,
    ExamSessionPayload,
} from '@/app/(dashboard)/teoria/lib/exam-session.types';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { webApiRoutes } from '@/lib/routes';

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
        // A ZodError on screen would put a stack trace where a person mid-exam
        // needs a sentence, so the reason is logged and the reader gets the same
        // message every other failure on this path produces.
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

/** A learner and a guest run the identical exam; two hand-written clients drifted in one sentence. */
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
    basePath: webApiRoutes.theoryExamSession.format(),
    createFailureMessage: 'Nie udało się utworzyć sesji.',
    restoreFailureMessage: 'Nie udało się przywrócić sesji.',
});

export const publicExamSessionClient = createExamSessionClient({
    basePath: webApiRoutes.guestTheoryExamSession.format(),
    createFailureMessage:
        'Nie udało się rozpocząć darmowego egzaminu próbnego.',
    restoreFailureMessage:
        'Nie udało się przywrócić darmowego egzaminu próbnego.',
});
