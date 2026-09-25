import { readExamAnswerBody } from '@/app/api/theory/exam-session/lib/django-exam-session';
import { theoryApiPaths } from '@/server/api-paths/theory';

import { forwardGuestExamSession } from '../../lib/public-exam-session';

export const dynamic = 'force-dynamic';

export async function POST(
    request: Request,
    context: { params: Promise<{ sessionId: string }> },
) {
    const body = await readExamAnswerBody(request);
    if (body instanceof Response) return body;

    const { sessionId } = await context.params;

    return forwardGuestExamSession(
        request,
        theoryApiPaths.publicExamSessionAnswers.format({ sessionId }),
        {
            method: 'POST',
            body,
            errorMessage: 'Nie udało się zapisać odpowiedzi.',
        },
    );
}
