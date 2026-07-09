import { NextResponse } from 'next/server';

import { z } from 'zod';

import { parseApiErrorMessage } from '@/lib/api-errors';
import { paymentCheckoutSessionSchema } from '@/lib/payments/schemas';
import { api } from '@/server';
import { paymentsApiPaths } from '@/server/api-paths/payments';

export const dynamic = 'force-dynamic';

const schoolServiceItemRequestSchema = z.object({
    serviceUuid: z.uuid(),
    quantity: z.number().int().min(1).max(100),
});

const checkoutSessionRequestSchema = z.object({
    priceCode: z.string().min(1).optional(),
    sourceType: z.enum(['driver_zone_material', 'school_service']).optional(),
    sourceUuid: z.uuid().optional(),
    quantity: z.number().int().min(1).max(100).optional(),
    schoolServiceItems: z.array(schoolServiceItemRequestSchema).optional(),
    idempotencyKey: z.string().trim().min(1).max(120).optional(),
    promotionCode: z.string().trim().min(1).max(40).optional(),
    acceptedConsents: z
        .array(
            z.enum([
                'TERMS_AND_CONDITIONS',
                'DIGITAL_CONTENT_ACCESS',
                'REFUND_POLICY',
                'SUBSCRIPTION_RENEWAL',
            ]),
        )
        .optional(),
    paymentScenario: z
        .enum([
            'success',
            'failure',
            'pending',
            'requires_action',
            'cancelled',
            'expired',
        ])
        .optional(),
});

export async function POST(request: Request) {
    const body = await request.json().catch(() => null);
    const parsedBody = checkoutSessionRequestSchema.safeParse(body);

    if (!parsedBody.success) {
        return NextResponse.json(
            { message: 'Nieprawidłowe dane płatności.' },
            { status: 400 },
        );
    }

    const response = await api.post(
        paymentsApiPaths.checkoutSessions.format(),
        parsedBody.data,
    );

    if (!response.ok) {
        return NextResponse.json(
            {
                message: await parseApiErrorMessage(
                    response,
                    'Nie udało się utworzyć płatności.',
                ),
            },
            { status: response.status },
        );
    }

    const data = await response.json();
    return NextResponse.json(paymentCheckoutSessionSchema.parse(data));
}
