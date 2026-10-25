import { z } from 'zod';

import { paymentPromotionRedemptionSchema } from '@/lib/payments/schemas';
import { paymentsApiPaths } from '@/server/api-paths/payments';
import { jsonPostProxy } from '@/server/route-proxy';

export const dynamic = 'force-dynamic';

const promotionCodeRedeemRequestSchema = z.object({
    code: z.string().trim().min(1).max(40),
});

export const POST = jsonPostProxy({
    requestSchema: promotionCodeRedeemRequestSchema,
    responseSchema: paymentPromotionRedemptionSchema,
    path: paymentsApiPaths.promotionCodeRedeem.format(),
    invalidRequestMessage: 'Podaj prawidłowy kod promocyjny.',
    failureMessage:
        'Nie udało się wykorzystać kodu promocyjnego. Spróbuj ponownie za chwilę.',
});
