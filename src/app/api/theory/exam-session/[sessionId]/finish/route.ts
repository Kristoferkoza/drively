import { api } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

import { proxyExamSessionResponse } from '../../_lib/django-exam-session';

export const dynamic = 'force-dynamic';

export async function POST(
    _request: Request,
    context: { params: Promise<{ sessionId: string }> },
) {
    const { sessionId } = await context.params;
    const response = await api.post(
        theoryApiPaths.examSessionFinish.format({ sessionId }),
    );

    return proxyExamSessionResponse(
        response,
        'Nie udało się zakończyć egzaminu.',
    );
}
