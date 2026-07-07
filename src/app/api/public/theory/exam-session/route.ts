import { z } from 'zod';

import { theoryApiPaths } from '@/server/api-paths/theory';

import { proxyExamSessionResponse } from '@/app/api/theory/exam-session/_lib/django-exam-session';

import {
    fetchPublicTheoryApi,
    getForwardedCookieHeader,
    withGuestExamCookie,
} from './_lib/public-exam-session';

export const dynamic = 'force-dynamic';

const createGuestExamSessionRequestSchema = z.object({
    licenseCategory: z.string().min(1),
});

export async function POST(request: Request) {
    const body = await request.json().catch(() => ({}));
    const parsedBody = createGuestExamSessionRequestSchema.safeParse(body);

    const response = await fetchPublicTheoryApi(
        theoryApiPaths.publicExamSessions.format(),
        {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                ...getForwardedCookieHeader(request),
            },
            body: JSON.stringify({
                licenseCategory: parsedBody.success
                    ? parsedBody.data.licenseCategory
                    : 'B',
            }),
        },
    );

    const proxiedResponse = await proxyExamSessionResponse(
        response,
        'Nie udało się rozpocząć darmowego egzaminu próbnego.',
    );

    return withGuestExamCookie(response, proxiedResponse);
}
