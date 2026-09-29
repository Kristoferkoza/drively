import { z } from 'zod';

import { theoryApiPaths } from '@/server/api-paths/theory';

import { forwardGuestExamSession } from './lib/public-exam-session';

export const dynamic = 'force-dynamic';

const createGuestExamSessionRequestSchema = z.object({
    licenseCategory: z.string().min(1),
});

export async function POST(request: Request) {
    const body: unknown = await request.json().catch(() => ({}));
    const parsedBody = createGuestExamSessionRequestSchema.safeParse(body);

    return forwardGuestExamSession(
        request,
        theoryApiPaths.publicExamSessions.format(),
        {
            method: 'POST',
            body: {
                licenseCategory: parsedBody.success
                    ? parsedBody.data.licenseCategory
                    : 'B',
            },
            errorMessage:
                'Nie udało się rozpocząć darmowego egzaminu próbnego.',
        },
    );
}
