import type {
    ExamAnswerKey,
    ExamSessionPayload,
} from '@/app/(dashboard)/teoria/lib/exam-session.types';

interface SubmitExamAnswerParams {
    sessionId: string;
    questionId: string;
    selectedAnswer: ExamAnswerKey | null;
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

const readExamSessionResponse = async (
    response: Response,
    fallbackErrorMessage: string,
) => {
    if (!response.ok) {
        throw new Error(await getApiErrorMessage(response, fallbackErrorMessage));
    }

    return (await response.json()) as ExamSessionPayload;
};

export const createExamSession = async (licenseCategoryCode: string) => {
    const response = await fetch('/api/theory/exam-session', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            licenseCategory: licenseCategoryCode,
        }),
    });

    return readExamSessionResponse(
        response,
        'Nie udało się utworzyć sesji.',
    );
};

export const getExamSession = async (sessionId: string) => {
    const response = await fetch(`/api/theory/exam-session/${sessionId}`);

    return readExamSessionResponse(
        response,
        'Nie udało się przywrócić sesji.',
    );
};

export const submitExamAnswer = async ({
    sessionId,
    questionId,
    selectedAnswer,
}: SubmitExamAnswerParams) => {
    const response = await fetch(
        `/api/theory/exam-session/${sessionId}/answer`,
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

    return readExamSessionResponse(
        response,
        'Nie udało się zapisać odpowiedzi.',
    );
};
