import type {
    MockExamAnswerKey,
    MockExamSessionPayload,
} from '@/app/(dashboard)/teoria/lib/mock-exam.types';

interface SubmitMockExamAnswerParams {
    sessionId: string;
    questionId: string;
    selectedAnswer: MockExamAnswerKey | null;
}

const getApiErrorMessage = async (response: Response, fallback: string) => {
    const body = await response.json().catch(() => null);

    if (
        body &&
        typeof body === 'object' &&
        'message' in body &&
        typeof body.message === 'string'
    ) {
        return body.message;
    }

    return fallback;
};

const readMockExamSessionResponse = async (
    response: Response,
    fallbackErrorMessage: string,
) => {
    if (!response.ok) {
        throw new Error(await getApiErrorMessage(response, fallbackErrorMessage));
    }

    return (await response.json()) as MockExamSessionPayload;
};

export const createMockExamSession = async () => {
    const response = await fetch('/api/theory/mock-exam/session', {
        method: 'POST',
    });

    return readMockExamSessionResponse(
        response,
        'Nie udało się utworzyć sesji.',
    );
};

export const getMockExamSession = async (sessionId: string) => {
    const response = await fetch(`/api/theory/mock-exam/session/${sessionId}`);

    return readMockExamSessionResponse(
        response,
        'Nie udało się przywrócić sesji.',
    );
};

export const submitMockExamAnswer = async ({
    sessionId,
    questionId,
    selectedAnswer,
}: SubmitMockExamAnswerParams) => {
    const response = await fetch(
        `/api/theory/mock-exam/session/${sessionId}/answer`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                questionId,
                selectedAnswer,
            }),
        },
    );

    return readMockExamSessionResponse(
        response,
        'Nie udało się zapisać odpowiedzi.',
    );
};
