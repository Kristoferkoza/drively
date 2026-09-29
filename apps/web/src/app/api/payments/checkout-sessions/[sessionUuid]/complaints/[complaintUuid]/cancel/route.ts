import { NextResponse } from 'next/server';

import { parseApiErrorMessage } from '@/lib/api-errors';
import { paymentComplaintSchema } from '@/lib/payments/schemas';
import { api } from '@/server';
import { paymentsApiPaths } from '@/server/api-paths/payments';

export const dynamic = 'force-dynamic';

interface PaymentComplaintCancelRouteContext {
    params: Promise<{ sessionUuid: string; complaintUuid: string }>;
}

export async function POST(
    _request: Request,
    { params }: PaymentComplaintCancelRouteContext,
) {
    const { sessionUuid, complaintUuid } = await params;
    const response = await api.post(
        paymentsApiPaths.checkoutSessionComplaintCancel.format({
            sessionUuid,
            complaintUuid,
        }),
        {},
    );

    if (!response.ok) {
        return NextResponse.json(
            {
                message: await parseApiErrorMessage(
                    response,
                    'Nie udało się anulować zgłoszenia płatności.',
                ),
            },
            { status: response.status },
        );
    }

    const data: unknown = await response.json();
    return NextResponse.json(paymentComplaintSchema.parse(data));
}
