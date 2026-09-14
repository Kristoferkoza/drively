import { NextResponse } from 'next/server';

import { z } from 'zod';

import { proxyExamSessionResponse } from '@/app/api/theory/exam-session/lib/django-exam-session';
import { theoryAnswerKeySchema } from '@/lib/theory/schemas';
import { theoryApiPaths } from '@/server/api-paths/theory';

import {
    fetchPublicTheoryApi,
    getForwardedCookieHeader,
    withGuestExamCookie,
} from '../../lib/public-exam-session';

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

    const response = await fetchPublicTheoryApi(
        theoryApiPaths.publicExamSessionAnswers.format({ sessionId }),
        {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                ...getForwardedCookieHeader(request),
            },
            body: JSON.stringify({
                questionId: parsedBody.data.questionId,
                selectedAnswer: parsedBody.data.selectedAnswer ?? null,
            }),
        },
    );

    const proxiedResponse = await proxyExamSessionResponse(
        response,
        'Nie udało się zapisać odpowiedzi.',
    );

    return withGuestExamCookie(response, proxiedResponse);
}
