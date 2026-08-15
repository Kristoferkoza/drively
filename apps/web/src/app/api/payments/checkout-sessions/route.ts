import { z } from 'zod';

import {
    paymentCheckoutSessionSchema,
    schoolServiceItemRequestSchema,
} from '@/lib/payments/schemas';
import { paymentsApiPaths } from '@/server/api-paths/payments';
import { jsonPostProxy } from '@/server/route-proxy';

export const dynamic = 'force-dynamic';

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

export const POST = jsonPostProxy({
    requestSchema: checkoutSessionRequestSchema,
    responseSchema: paymentCheckoutSessionSchema,
    path: paymentsApiPaths.checkoutSessions.format(),
    invalidRequestMessage: 'Nieprawidłowe dane płatności.',
    failureMessage: 'Nie udało się utworzyć płatności.',
});
