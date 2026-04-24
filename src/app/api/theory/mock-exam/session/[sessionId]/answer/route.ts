import { NextResponse } from 'next/server';

import { submitMockExamAnswer } from '@/app/(dashboard)/teoria/lib/mock-exam.server';
import type { MockExamAnswerKey } from '@/app/(dashboard)/teoria/lib/mock-exam.types';

export const dynamic = 'force-dynamic';

export async function POST(
    request: Request,
    context: { params: Promise<{ sessionId: string }> },
) {
    const { sessionId } = await context.params;
    const body = (await request.json()) as {
        selectedAnswer?: MockExamAnswerKey | null;
    };

    const session = submitMockExamAnswer({
        sessionId,
        selectedAnswer: body.selectedAnswer ?? null,
    });

    if (!session) {
        return NextResponse.json(
            { message: 'Nie znaleziono sesji egzaminu.' },
            { status: 404 },
        );
    }

    return NextResponse.json(session);
}