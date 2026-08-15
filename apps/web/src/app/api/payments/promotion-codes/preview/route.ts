import { z } from 'zod';

import {
    paymentPromotionCodePreviewResponseSchema,
    schoolServiceItemRequestSchema,
} from '@/lib/payments/schemas';
import { paymentsApiPaths } from '@/server/api-paths/payments';
import { jsonPostProxy } from '@/server/route-proxy';

export const dynamic = 'force-dynamic';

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

export const POST = jsonPostProxy({
    requestSchema: promotionCodePreviewRequestSchema,
    responseSchema: paymentPromotionCodePreviewResponseSchema,
    path: paymentsApiPaths.promotionCodePreview.format(),
    invalidRequestMessage: 'Podaj prawidłowe dane kodu promocyjnego.',
    failureMessage: 'Nie udało się sprawdzić kodu promocyjnego.',
});
