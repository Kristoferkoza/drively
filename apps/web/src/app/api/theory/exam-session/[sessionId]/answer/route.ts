import { api } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

import {
    proxyExamSessionResponse,
    readExamAnswerBody,
} from '../../lib/django-exam-session';

export const dynamic = 'force-dynamic';

export async function POST(
    request: Request,
    context: { params: Promise<{ sessionId: string }> },
) {
    const { sessionId } = await context.params;
    const body = await readExamAnswerBody(request);
    if (body instanceof Response) return body;

    const response = await api.post(
        theoryApiPaths.examSessionAnswers.format({ sessionId }),
        body,
    );

    return proxyExamSessionResponse(
        response,
        'Nie udało się zapisać odpowiedzi.',
    );
}
