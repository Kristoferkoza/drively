import { RotateCcw } from 'lucide-react';

import { formatDateTime } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import { getPaymentRefundStatusLabel } from '@/lib/payments/labels';
import type { PaymentCheckoutSession } from '@/lib/payments/schemas';

import { PaymentResultInfoItem } from './PaymentResultInfoItem';
import { PaymentSectionCard } from './PaymentSectionCard';

interface PaymentRefundsDetailsProps {
    session: PaymentCheckoutSession;
}

export const PaymentRefundsDetails = ({ session }: PaymentRefundsDetailsProps) => {
    if (session.refunds.length === 0) return null;

    return (
        <PaymentSectionCard
            icon={RotateCcw}
            title="Zwroty"
            description="Zwroty i korekty powiązane z tą płatnością."
        >
            {session.refunds.map((refund) => (
                <div
                    key={refund.uuid}
                    className="bg-background grid gap-3 rounded-lg border p-3 text-sm sm:grid-cols-2 xl:grid-cols-5"
                >
                    <PaymentResultInfoItem
                        label="Status"
                        value={getPaymentRefundStatusLabel(refund.status)}
                    />
                    <PaymentResultInfoItem
                        label="Kwota"
                        value={formatMoney(refund.amount, {
                            currency: refund.currency,
                        })}
                    />
                    <PaymentResultInfoItem
                        label="Opłata operatora"
                        value={formatMoney(refund.providerFeeAmount, {
                            currency: refund.currency,
                        })}
                    />
                    <PaymentResultInfoItem
                        label="Dla sprzedawcy"
                        value={formatMoney(refund.sellerAmount, {
                            currency: refund.currency,
                        })}
                    />
                    <PaymentResultInfoItem
                        label="Data"
                        value={
                            refund.processedAt
                                ? formatDateTime(refund.processedAt)
                                : 'Oczekuje'
                        }
                    />
                    {refund.reason && (
                        <p className="text-muted-foreground sm:col-span-2 xl:col-span-5">
                            {refund.reason}
                        </p>
                    )}
                </div>
            ))}
        </PaymentSectionCard>
    );
};
