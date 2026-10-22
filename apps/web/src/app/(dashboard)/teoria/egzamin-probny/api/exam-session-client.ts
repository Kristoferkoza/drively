import type { ExamSessionPayload } from '@/app/(dashboard)/teoria/lib/schemas';
import { examSessionPayloadSchema } from '@/app/(dashboard)/teoria/lib/schemas';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { webApiRoutes } from '@/lib/routes';
import type { TheoryAnswerKey } from '@/lib/theory/schemas';

interface SubmitExamAnswerParams {
    sessionId: string;
    questionId: string;
    selectedAnswer: TheoryAnswerKey | null;
}

export interface ExamSessionApiClient {
    createExamSession: (
        licenseCategoryCode: string,
        accelerated?: boolean,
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

const requestExamSession = async (
    send: () => Promise<Response>,
    failureMessage: string,
): Promise<ExamSessionPayload> => {
    let response: Response;

    try {
        response = await send();
    } catch {
        // A request that never arrives rejects with the browser's own
        // English sentence, and this screen shows the message verbatim to
        // somebody mid-exam.
        throw new Error(failureMessage);
    }

    return readExamSessionResponse(response, failureMessage);
};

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
    createExamSession: async (
        licenseCategoryCode: string,
        accelerated = false,
    ) =>
        requestExamSession(
            () =>
                postJson(basePath, {
                    licenseCategory: licenseCategoryCode,
                    accelerated,
                }),
            createFailureMessage,
        ),

    getExamSession: async (sessionId: string) =>
        requestExamSession(
            () => fetch(`${basePath}/${sessionId}`),
            restoreFailureMessage,
        ),

    submitExamAnswer: async ({
        sessionId,
        questionId,
        selectedAnswer,
    }: SubmitExamAnswerParams) =>
        requestExamSession(
            () =>
                postJson(`${basePath}/${sessionId}/answer`, {
                    questionId,
                    selectedAnswer,
                }),
            'Nie udało się zapisać odpowiedzi.',
        ),
});

export const authenticatedExamSessionClient = createExamSessionClient({
    basePath: webApiRoutes.theoryExamSession.format(),
    createFailureMessage:
        'Nie udało się rozpocząć egzaminu próbnego. Spróbuj ponownie.',
    restoreFailureMessage:
        'Nie udało się wrócić do rozpoczętego egzaminu próbnego. Spróbuj ponownie.',
});

export const publicExamSessionClient = createExamSessionClient({
    basePath: webApiRoutes.guestTheoryExamSession.format(),
    createFailureMessage:
        'Nie udało się rozpocząć darmowego egzaminu próbnego.',
    restoreFailureMessage:
        'Nie udało się przywrócić darmowego egzaminu próbnego.',
});
