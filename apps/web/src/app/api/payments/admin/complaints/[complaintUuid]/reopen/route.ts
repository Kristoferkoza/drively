import { NextResponse } from 'next/server';

import { parseApiErrorMessage } from '@/lib/api-errors';
import { paymentComplaintSchema } from '@/lib/payments/schemas';
import { api } from '@/server';
import { paymentsApiPaths } from '@/server/api-paths/payments';

export const dynamic = 'force-dynamic';

interface PaymentComplaintAdminReopenRouteContext {
    params: Promise<{ complaintUuid: string }>;
}

export async function POST(
    _request: Request,
    { params }: PaymentComplaintAdminReopenRouteContext,
) {
    const { complaintUuid } = await params;
    const response = await api.post(
        paymentsApiPaths.paymentComplaintAdminReopen.format({ complaintUuid }),
        {},
    );

    if (!response.ok) {
        return NextResponse.json(
            {
                message: await parseApiErrorMessage(
                    response,
                    'Nie udało się otworzyć reklamacji ponownie.',
                ),
            },
            { status: response.status },
        );
    }

    const data: unknown = await response.json();
    return NextResponse.json(paymentComplaintSchema.parse(data));
}
