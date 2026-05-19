import { api } from '@/server';

import { proxyExamSessionResponse } from '../_lib/django-exam-session';

export const dynamic = 'force-dynamic';

export async function GET(
    _request: Request,
    context: { params: Promise<{ sessionId: string }> },
) {
    const { sessionId } = await context.params;
    const response = await api.get(
        `/api/v1/theory/exam-sessions/${sessionId}/`,
    );

    return proxyExamSessionResponse(
        response,
        'Nie znaleziono sesji egzaminu.',
    );
}
