import { NextResponse } from 'next/server';

import { getMockExamSession } from '@/app/(dashboard)/teoria/lib/mock-exam.server';

export const dynamic = 'force-dynamic';

export async function GET(
    _request: Request,
    context: { params: Promise<{ sessionId: string }> },
) {
    const { sessionId } = await context.params;
    const session = getMockExamSession(sessionId);

    if (!session) {
        return NextResponse.json(
            { message: 'Nie znaleziono sesji egzaminu.' },
            { status: 404 },
        );
    }

    return NextResponse.json(session);
}
