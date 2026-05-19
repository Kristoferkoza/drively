import { api } from '@/server';

import { proxyExamSessionResponse } from './_lib/django-exam-session';

export const dynamic = 'force-dynamic';

export async function POST() {
    const response = await api.post('/api/v1/theory/exam-sessions/');

    return proxyExamSessionResponse(
        response,
        'Nie udało się rozpocząć egzaminu.',
    );
}
