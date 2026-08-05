import { examSessionPayloadSchema } from '@/app/(dashboard)/teoria/lib/exam-session.schemas';
import type {
    ExamAnswerKey,
    ExamSessionPayload,
} from '@/app/(dashboard)/teoria/lib/exam-session.types';
import { parseApiErrorMessage } from '@/lib/api-errors';

interface FinishExamSessionParams {
    sessionId: string;
}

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
    finishExamSession: (
        params: FinishExamSessionParams,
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

const createExamSession = async (licenseCategoryCode: string) => {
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

const getExamSession = async (sessionId: string) => {
    const response = await fetch(`/api/theory/exam-session/${sessionId}`);

    return readExamSessionResponse(response, 'Nie udało się przywrócić sesji.');
};

const submitExamAnswer = async ({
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

const finishExamSession = async ({ sessionId }: FinishExamSessionParams) => {
    const response = await fetch(
        `/api/theory/exam-session/${sessionId}/finish`,
        {
            method: 'POST',
        },
    );

    return readExamSessionResponse(
        response,
        'Nie udało się zakończyć egzaminu.',
    );
};

export const authenticatedExamSessionClient: ExamSessionApiClient = {
    createExamSession,
    getExamSession,
    submitExamAnswer,
    finishExamSession,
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
    finishExamSession: async ({ sessionId }: FinishExamSessionParams) => {
        const response = await fetch(
            `/api/public/theory/exam-session/${sessionId}/finish`,
            {
                method: 'POST',
            },
        );

        return readExamSessionResponse(
            response,
            'Nie udało się zakończyć egzaminu.',
        );
    },
};
