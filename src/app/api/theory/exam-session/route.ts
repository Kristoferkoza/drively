import { z } from 'zod';

import { getTheoryLang } from '@/app/(dashboard)/teoria/lib/theory-locale';
import { api } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

import { proxyExamSessionResponse } from './_lib/django-exam-session';

export const dynamic = 'force-dynamic';

const createExamSessionRequestSchema = z.object({
    licenseCategory: z.string().min(1),
});

export async function POST(request: Request) {
    const body = await request.json().catch(() => ({}));
    const parsedBody = createExamSessionRequestSchema.safeParse(body);
    const lang = await getTheoryLang();

    const response = await api.post(theoryApiPaths.examSessions.format(), {
        licenseCategory: parsedBody.success
            ? parsedBody.data.licenseCategory
            : 'B',
        ...(lang ? { language: lang } : {}),
    });

    return proxyExamSessionResponse(
        response,
        'Nie udało się rozpocząć egzaminu.',
    );
}
