import { z } from 'zod';

import { paymentComplaintSchema } from '@/lib/payments/schemas';
import { paymentComplaintSupportStatusSchema } from '@/lib/payments/schemas/complaints';
import { paymentsApiPaths } from '@/server/api-paths/payments';
import { jsonPostProxy } from '@/server/route-proxy';

export const dynamic = 'force-dynamic';

const paymentComplaintAdminResolveRequestSchema = z.object({
    status: paymentComplaintSupportStatusSchema,
    resolutionNote: z.string().trim().max(4000).optional().default(''),
    createRefund: z.boolean().optional().default(false),
    refundAmount: z.number().int().positive().nullable().optional(),
    refundType: z
        .enum(['WITHDRAWAL', 'SCHOOL_CANCELLATION', 'LATE_CANCELLATION'])
        .nullable()
        .optional(),
});

export const POST = jsonPostProxy({
    requestSchema: paymentComplaintAdminResolveRequestSchema,
    responseSchema: paymentComplaintSchema,
    path: (params: { complaintUuid: string }) =>
        paymentsApiPaths.paymentComplaintAdminResolve.format(params),
    invalidRequestMessage: 'Uzupełnij decyzję supportu dla zgłoszenia.',
    failureMessage: 'Nie udało się zaktualizować zgłoszenia płatności.',
});
