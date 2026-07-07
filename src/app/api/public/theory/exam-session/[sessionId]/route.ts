import { theoryApiPaths } from '@/server/api-paths/theory';

import { proxyExamSessionResponse } from '@/app/api/theory/exam-session/_lib/django-exam-session';

import {
    fetchPublicTheoryApi,
    getForwardedCookieHeader,
    withGuestExamCookie,
} from '../_lib/public-exam-session';

export const dynamic = 'force-dynamic';

export async function GET(
    request: Request,
    context: { params: Promise<{ sessionId: string }> },
) {
    const { sessionId } = await context.params;
    const response = await fetchPublicTheoryApi(
        theoryApiPaths.publicExamSession.format({ sessionId }),
        {
            method: 'GET',
            headers: {
                Accept: 'application/json',
                ...getForwardedCookieHeader(request),
            },
        },
    );

    const proxiedResponse = await proxyExamSessionResponse(
        response,
        'Nie znaleziono darmowej sesji egzaminu próbnego.',
    );

    return withGuestExamCookie(response, proxiedResponse);
}
