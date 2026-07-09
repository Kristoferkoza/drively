import { NextResponse } from 'next/server';

import { z } from 'zod';

import { parseApiErrorMessage } from '@/lib/api-errors';
import { paymentComplaintResponseSchema } from '@/lib/payments/schemas';
import { api } from '@/server';
import { paymentsApiPaths } from '@/server/api-paths/payments';

export const dynamic = 'force-dynamic';

const optionalContactEmailSchema = z.preprocess(
    (value) => (typeof value === 'string' ? value.trim() : value),
    z.union([z.email(), z.literal('')]).optional(),
);

const paymentComplaintRequestSchema = z.object({
    complaintType: z.enum([
        'REFUND_REQUEST',
        'ACCESS_PROBLEM',
        'INVOICE_REQUEST',
        'OTHER',
    ]),
    subject: z.string().trim().min(5).max(160),
    message: z.string().trim().min(20).max(4000),
    contactEmail: optionalContactEmailSchema,
    requestedAmount: z.number().int().nonnegative().nullable().optional(),
});

interface PaymentComplaintRouteContext {
    params: Promise<{ sessionUuid: string }>;
}

export async function POST(
    request: Request,
    { params }: PaymentComplaintRouteContext,
) {
    const { sessionUuid } = await params;
    const body = await request.json().catch(() => null);
    const parsedBody = paymentComplaintRequestSchema.safeParse(body);

    if (!parsedBody.success) {
        return NextResponse.json(
            { message: 'Opisz zgłoszenie płatności bardziej szczegółowo.' },
            { status: 400 },
        );
    }

    const response = await api.post(
        paymentsApiPaths.checkoutSessionComplaints.format({ sessionUuid }),
        parsedBody.data,
    );

    if (!response.ok) {
        return NextResponse.json(
            {
                message: await parseApiErrorMessage(
                    response,
                    'Nie udało się wysłać zgłoszenia płatności.',
                ),
            },
            { status: response.status },
        );
    }

    const data = await response.json();
    return NextResponse.json(paymentComplaintResponseSchema.parse(data));
}
