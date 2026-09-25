import { theoryApiPaths } from '@/server/api-paths/theory';

import { forwardGuestExamSession } from '../lib/public-exam-session';

export const dynamic = 'force-dynamic';

export async function GET(
    request: Request,
    context: { params: Promise<{ sessionId: string }> },
) {
    const { sessionId } = await context.params;

    return forwardGuestExamSession(
        request,
        theoryApiPaths.publicExamSession.format({ sessionId }),
        {
            method: 'GET',
            errorMessage: 'Nie znaleziono darmowej sesji egzaminu próbnego.',
        },
    );
}
