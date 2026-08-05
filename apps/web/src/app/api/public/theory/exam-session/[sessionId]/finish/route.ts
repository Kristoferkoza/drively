import { proxyExamSessionResponse } from '@/app/api/theory/exam-session/lib/django-exam-session';
import { theoryApiPaths } from '@/server/api-paths/theory';

import {
    fetchPublicTheoryApi,
    getForwardedCookieHeader,
    withGuestExamCookie,
} from '../../lib/public-exam-session';

export const dynamic = 'force-dynamic';

export async function POST(
    request: Request,
    context: { params: Promise<{ sessionId: string }> },
) {
    const { sessionId } = await context.params;
    const response = await fetchPublicTheoryApi(
        theoryApiPaths.publicExamSessionFinish.format({ sessionId }),
        {
            method: 'POST',
            headers: getForwardedCookieHeader(request),
        },
    );

    // This route used to hand Django's payload straight to the browser while its
    // seven siblings translated theirs, so finishing a free mock exam returned
    // `startedAt` / `serverNow` / `globalDeadlineAt` as ISO strings where the
    // client reads `startedAtMs` / `serverNowMs` / `globalDeadlineAtMs` as
    // numbers. The cast in `examSessionClient` swallowed it whole (L26-HYG-07).
    const proxiedResponse = await proxyExamSessionResponse(
        response,
        'Nie udało się zakończyć egzaminu.',
    );

    return withGuestExamCookie(response, proxiedResponse);
}
