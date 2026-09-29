import { NextResponse } from 'next/server';

import { z } from 'zod';

import { parseApiErrorMessage } from '@/lib/api-errors';
import { paymentComplaintSchema } from '@/lib/payments/schemas';
import { api } from '@/server';
import { paymentsApiPaths } from '@/server/api-paths/payments';

export const dynamic = 'force-dynamic';

const paymentComplaintAdminResolveRequestSchema = z.object({
    status: z.enum(['IN_REVIEW', 'RESOLVED', 'REJECTED', 'CANCELLED']),
    resolutionNote: z.string().trim().max(4000).optional().default(''),
    createRefund: z.boolean().optional().default(false),
    refundAmount: z.number().int().positive().nullable().optional(),
    refundType: z
        .enum(['WITHDRAWAL', 'SCHOOL_CANCELLATION', 'LATE_CANCELLATION'])
        .nullable()
        .optional(),
});

interface PaymentComplaintAdminResolveRouteContext {
    params: Promise<{ complaintUuid: string }>;
}

export async function POST(
    request: Request,
    { params }: PaymentComplaintAdminResolveRouteContext,
) {
    const { complaintUuid } = await params;
    const body: unknown = await request.json().catch(() => null);
    const parsedBody =
        paymentComplaintAdminResolveRequestSchema.safeParse(body);

    if (!parsedBody.success) {
        return NextResponse.json(
            { message: 'Uzupełnij decyzję supportu dla zgłoszenia.' },
            { status: 400 },
        );
    }

    const response = await api.post(
        paymentsApiPaths.paymentComplaintAdminResolve.format({ complaintUuid }),
        parsedBody.data,
    );

    if (!response.ok) {
        return NextResponse.json(
            {
                message: await parseApiErrorMessage(
                    response,
                    'Nie udało się zaktualizować zgłoszenia płatności.',
                ),
            },
            { status: response.status },
        );
    }

    const data: unknown = await response.json();
    return NextResponse.json(paymentComplaintSchema.parse(data));
}
