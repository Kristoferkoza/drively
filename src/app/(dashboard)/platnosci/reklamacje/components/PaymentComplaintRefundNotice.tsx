import { RotateCcw } from 'lucide-react';

import { IconText } from '@/components/IconText';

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
    <IconText
        icon={RotateCcw}
        iconTone="primary"
        size="sm"
        align="start"
        className="rounded-lg border p-3 text-sm"
    >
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
    </IconText>
);
