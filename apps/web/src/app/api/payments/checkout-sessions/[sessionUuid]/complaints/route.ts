import { z } from 'zod';

import { paymentComplaintSchema } from '@/lib/payments/schemas';
import { paymentComplaintTypeSchema } from '@/lib/payments/schemas/complaints';
import { paymentsApiPaths } from '@/server/api-paths/payments';
import { jsonPostProxy } from '@/server/route-proxy';

export const dynamic = 'force-dynamic';

const optionalContactEmailSchema = z.preprocess(
    (value) => (typeof value === 'string' ? value.trim() : value),
    z.union([z.email(), z.literal('')]).optional(),
);

const paymentComplaintRequestSchema = z.object({
    complaintType: paymentComplaintTypeSchema,
    subject: z.string().trim().min(5).max(160),
    message: z.string().trim().min(20).max(4000),
    contactEmail: optionalContactEmailSchema,
    requestedAmount: z.number().int().nonnegative().nullable().optional(),
});

export const POST = jsonPostProxy({
    requestSchema: paymentComplaintRequestSchema,
    responseSchema: paymentComplaintSchema,
    path: (params: { sessionUuid: string }) =>
        paymentsApiPaths.checkoutSessionComplaints.format(params),
    invalidRequestMessage: 'Opisz zgłoszenie płatności bardziej szczegółowo.',
    failureMessage: 'Nie udało się wysłać zgłoszenia płatności.',
});
