import { RotateCcw } from 'lucide-react';

import { formatDateTime } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import { getPaymentRefundStatusLabel } from '@/lib/payments/labels';
import type { PaymentComplaint } from '@/lib/payments/schemas';

interface PaymentComplaintRefundNoticeProps {
    refund: NonNullable<PaymentComplaint['refund']>;
}

export const PaymentComplaintRefundNotice = ({
    refund,
}: PaymentComplaintRefundNoticeProps) => (
    <div className="flex items-start gap-3 rounded-lg border p-3 text-sm">
        <RotateCcw className="text-primary mt-0.5 size-4" aria-hidden="true" />
        <div>
            <p className="font-bold">
                Powiązany zwrot:{' '}
                {formatMoney(refund.amount, { currency: refund.currency })}
            </p>
            <p className="text-muted-foreground">
                {getPaymentRefundStatusLabel(refund.status)} ·{' '}
                {refund.processedAt
                    ? formatDateTime(refund.processedAt)
                    : 'oczekuje na realizację'}
            </p>
        </div>
    </div>
);
