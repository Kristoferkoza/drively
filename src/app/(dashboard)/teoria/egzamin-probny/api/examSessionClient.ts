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

const readExamSessionResponse = async (
    response: Response,
    fallbackErrorMessage: string,
) => {
    if (!response.ok) {
        throw new Error(
            await parseApiErrorMessage(response, fallbackErrorMessage),
        );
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

    return readExamSessionResponse(response, 'Nie udało się utworzyć sesji.');
};

export const getExamSession = async (sessionId: string) => {
    const response = await fetch(`/api/theory/exam-session/${sessionId}`);

    return readExamSessionResponse(response, 'Nie udało się przywrócić sesji.');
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
