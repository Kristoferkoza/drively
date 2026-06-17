import { NextResponse } from 'next/server';

import { z } from 'zod';

import { parseApiErrorMessage } from '@/lib/api-errors';
import { paymentPromotionCodePreviewResponseSchema } from '@/lib/payments/schemas';
import { api } from '@/server';
import { paymentsApiPaths } from '@/server/api-paths/payments';

export const dynamic = 'force-dynamic';

const schoolServiceItemRequestSchema = z.object({
    serviceUuid: z.uuid(),
    quantity: z.number().int().min(1).max(100),
});

const promotionCodePreviewRequestSchema = z.object({
    code: z.string().trim().min(1).max(40),
    priceCode: z.string().trim().min(1).optional(),
    sourceType: z
        .enum(['driver_zone_material', 'course_enrollment', 'school_service'])
        .optional(),
    sourceUuid: z.uuid().optional(),
    amount: z.number().int().nonnegative().optional(),
    quantity: z.number().int().min(1).max(100).optional(),
    schoolServiceItems: z.array(schoolServiceItemRequestSchema).optional(),
});

export async function POST(request: Request) {
    const body = await request.json().catch(() => null);
    const parsedBody = promotionCodePreviewRequestSchema.safeParse(body);

    if (!parsedBody.success) {
        return NextResponse.json(
            { message: 'Podaj prawidłowe dane kodu promocyjnego.' },
            { status: 400 },
        );
    }

    const response = await api.post(
        paymentsApiPaths.promotionCodePreview.format(),
        parsedBody.data,
    );

    if (!response.ok) {
        return NextResponse.json(
            {
                message: await parseApiErrorMessage(
                    response,
                    'Nie udało się sprawdzić kodu promocyjnego.',
                ),
            },
            { status: response.status },
        );
    }

    const data = await response.json();
    return NextResponse.json(
        paymentPromotionCodePreviewResponseSchema.parse(data),
    );
}
