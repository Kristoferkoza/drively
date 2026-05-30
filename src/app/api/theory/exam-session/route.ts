import { z } from 'zod';

import { api } from '@/server';

import { proxyExamSessionResponse } from './_lib/django-exam-session';

export const dynamic = 'force-dynamic';

const createExamSessionRequestSchema = z.object({
    licenseCategory: z.string().min(1),
});

export async function POST(request: Request) {
    const body = await request.json().catch(() => ({}));
    const parsedBody = createExamSessionRequestSchema.safeParse(body);

    const response = await api.post('/api/v1/theory/exam-sessions/', {
        licenseCategory: parsedBody.success
            ? parsedBody.data.licenseCategory
            : 'B',
    });

    return proxyExamSessionResponse(
        response,
        'Nie udało się rozpocząć egzaminu.',
    );
}
