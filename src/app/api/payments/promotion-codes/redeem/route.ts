import { NextResponse } from 'next/server';

import { z } from 'zod';

import { parseApiErrorMessage } from '@/lib/api-errors';
import { paymentPromotionRedemptionResponseSchema } from '@/lib/payments/schemas';
import { api } from '@/server';
import { paymentsApiPaths } from '@/server/api-paths/payments';

export const dynamic = 'force-dynamic';

const promotionCodeRedeemRequestSchema = z.object({
    code: z.string().trim().min(1).max(40),
});

export async function POST(request: Request) {
    const body = await request.json().catch(() => null);
    const parsedBody = promotionCodeRedeemRequestSchema.safeParse(body);

    if (!parsedBody.success) {
        return NextResponse.json(
            { message: 'Podaj prawidłowy kod promocyjny.' },
            { status: 400 },
        );
    }

    const response = await api.post(
        paymentsApiPaths.promotionCodeRedeem.format(),
        parsedBody.data,
    );

    if (!response.ok) {
        return NextResponse.json(
            {
                message: await parseApiErrorMessage(
                    response,
                    'Nie udało się wykorzystać kodu promocyjnego.',
                ),
            },
            { status: response.status },
        );
    }

    const data = await response.json();
    return NextResponse.json(
        paymentPromotionRedemptionResponseSchema.parse(data),
    );
}
