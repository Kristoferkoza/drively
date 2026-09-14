import { NextResponse } from 'next/server';

import { z } from 'zod';

import { theoryAnswerKeySchema } from '@/lib/theory/schemas';
import { api } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

import { proxyExamSessionResponse } from '../../lib/django-exam-session';

export const dynamic = 'force-dynamic';

const answerRequestSchema = z.object({
    questionId: z.string().min(1),
    selectedAnswer: theoryAnswerKeySchema.nullable().optional(),
});

export async function POST(
    request: Request,
    context: { params: Promise<{ sessionId: string }> },
) {
    const { sessionId } = await context.params;
    const body = await request.json().catch(() => null);
    const parsedBody = answerRequestSchema.safeParse(body);

    if (!parsedBody.success) {
        return NextResponse.json(
            { message: 'Nieprawidłowe dane odpowiedzi.' },
            { status: 400 },
        );
    }

    const response = await api.post(
        theoryApiPaths.examSessionAnswers.format({ sessionId }),
        {
            questionId: parsedBody.data.questionId,
            selectedAnswer: parsedBody.data.selectedAnswer ?? null,
        },
    );

    return proxyExamSessionResponse(
        response,
        'Nie udało się zapisać odpowiedzi.',
    );
}
