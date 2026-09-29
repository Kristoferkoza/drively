import { z } from 'zod';

import { api } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

import { proxyExamSessionResponse } from './lib/django-exam-session';

export const dynamic = 'force-dynamic';

const createExamSessionRequestSchema = z.object({
    licenseCategory: z.string().min(1),
    accelerated: z.boolean().optional(),
});

export async function POST(request: Request) {
    const body: unknown = await request.json().catch(() => ({}));
    const parsedBody = createExamSessionRequestSchema.safeParse(body);

    const response = await api.post(theoryApiPaths.examSessions.format(), {
        licenseCategory: parsedBody.success
            ? parsedBody.data.licenseCategory
            : 'B',
        accelerated: parsedBody.success && parsedBody.data.accelerated === true,
    });

    return proxyExamSessionResponse(
        response,
        'Nie udało się rozpocząć egzaminu.',
    );
}
