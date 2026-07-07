import { NextResponse } from 'next/server';

import { theoryApiPaths } from '@/server/api-paths/theory';

import {
    fetchPublicTheoryApi,
    getForwardedCookieHeader,
    withGuestExamCookie,
} from '../../_lib/public-exam-session';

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

    const data = await response.json().catch(() => null);
    return withGuestExamCookie(
        response,
        NextResponse.json(data, { status: response.status }),
    );
}
