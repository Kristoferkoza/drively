import { ReceiptText } from 'lucide-react';

import { formatMoney } from '@/lib/formatters/money';
import { getPaymentOrderStatusLabel } from '@/lib/payments/labels';
import type { PaymentCheckoutSession } from '@/lib/payments/schemas';

import { PaymentSectionCard } from './PaymentSectionCard';

interface PaymentOrderDetailsProps {
    session: PaymentCheckoutSession;
}

export const PaymentOrderDetails = ({ session }: PaymentOrderDetailsProps) => {
    if (!session.orderUuid) return null;

    return (
        <PaymentSectionCard
            icon={ReceiptText}
            title="Zamówienie"
            description={`Status zamówienia: ${getPaymentOrderStatusLabel(session.orderStatus)}`}
        >
            {session.orderLines.map((line) => (
                <div
                    key={line.uuid}
                    className="bg-background flex flex-col gap-2 rounded-none border p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                    <div className="min-w-0 space-y-1">
                        <p className="font-bold wrap-break-word">
                            {line.label}
                        </p>
                        <p className="text-muted-foreground">
                            {line.quantity} ×{' '}
                            {formatMoney(line.unitAmount, {
                                currency: line.currency,
                            })}
                        </p>
                    </div>
                    {/* One line per item, all right-aligned in a column, so the
                        digits have to line up: this is the same reason the
                        summary tiles above carry tabular figures. */}
                    <p className="font-bold tabular-nums sm:text-right">
                        {formatMoney(line.totalAmount, {
                            currency: line.currency,
                        })}
                    </p>
                </div>
            ))}
        </PaymentSectionCard>
    );
};
