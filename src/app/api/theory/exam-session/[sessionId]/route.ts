import { NextResponse } from 'next/server';

import { getExamSession } from '@/app/(dashboard)/teoria/lib/exam-session.server';

export const dynamic = 'force-dynamic';

export async function GET(
    _request: Request,
    context: { params: Promise<{ sessionId: string }> },
) {
    const { sessionId } = await context.params;
    const session = getExamSession(sessionId);

    if (!session) {
        return NextResponse.json(
            { message: 'Nie znaleziono sesji egzaminu.' },
            { status: 404 },
        );
    }

    return NextResponse.json(session);
}
