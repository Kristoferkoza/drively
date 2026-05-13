import { NextResponse } from 'next/server';
import { z } from 'zod';

import { submitMockExamAnswer } from '@/app/(dashboard)/teoria/lib/mock-exam.server';

export const dynamic = 'force-dynamic';

const answerRequestSchema = z.object({
    questionId: z.string().min(1).optional(),
    selectedAnswer: z.enum(['TAK', 'NIE', 'A', 'B', 'C']).nullable().optional(),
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

    const result = submitMockExamAnswer({
        sessionId,
        questionId: parsedBody.data.questionId,
        selectedAnswer: parsedBody.data.selectedAnswer ?? null,
    });

    if (result.status === 'not-found') {
        return NextResponse.json(
            { message: 'Nie znaleziono sesji egzaminu.' },
            { status: 404 },
        );
    }

    if (result.status === 'stale-question') {
        return NextResponse.json(
            { message: 'Odpowiedź dotyczy nieaktualnego pytania.' },
            { status: 409 },
        );
    }

    if (result.status === 'invalid-answer') {
        return NextResponse.json(
            { message: 'Wybrana odpowiedź nie pasuje do aktualnego pytania.' },
            { status: 400 },
        );
    }

    return NextResponse.json(result.session);
}
