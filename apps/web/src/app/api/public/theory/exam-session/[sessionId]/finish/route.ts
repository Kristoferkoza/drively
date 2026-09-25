import { theoryApiPaths } from '@/server/api-paths/theory';

import { forwardGuestExamSession } from '../../lib/public-exam-session';

export const dynamic = 'force-dynamic';

export async function POST(
    request: Request,
    context: { params: Promise<{ sessionId: string }> },
) {
    const { sessionId } = await context.params;

    return forwardGuestExamSession(
        request,
        theoryApiPaths.publicExamSessionFinish.format({ sessionId }),
        { method: 'POST', errorMessage: 'Nie udało się zakończyć egzaminu.' },
    );
}
