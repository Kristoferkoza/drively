import type {
    ExamAnswerKey,
    ExamSessionPayload,
} from '@/app/(dashboard)/teoria/lib/exam-session.types';
import { parseApiErrorMessage } from '@/lib/api-errors';

export interface SubmitExamAnswerParams {
    sessionId: string;
    questionId: string;
    selectedAnswer: ExamAnswerKey | null;
}

export interface ExamSessionApiClient {
    createExamSession: (licenseCategoryCode: string) => Promise<ExamSessionPayload>;
    getExamSession: (sessionId: string) => Promise<ExamSessionPayload>;
    submitExamAnswer: (
        params: SubmitExamAnswerParams,
    ) => Promise<ExamSessionPayload>;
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

export const authenticatedExamSessionClient: ExamSessionApiClient = {
    createExamSession,
    getExamSession,
    submitExamAnswer,
};

export const publicExamSessionClient: ExamSessionApiClient = {
    createExamSession: async (licenseCategoryCode: string) => {
        const response = await fetch('/api/public/theory/exam-session', {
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
            'Nie udało się rozpocząć darmowego egzaminu próbnego.',
        );
    },
    getExamSession: async (sessionId: string) => {
        const response = await fetch(
            `/api/public/theory/exam-session/${sessionId}`,
        );

        return readExamSessionResponse(
            response,
            'Nie udało się przywrócić darmowego egzaminu próbnego.',
        );
    },
    submitExamAnswer: async ({
        sessionId,
        questionId,
        selectedAnswer,
    }: SubmitExamAnswerParams) => {
        const response = await fetch(
            `/api/public/theory/exam-session/${sessionId}/answer`,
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
    },
};
