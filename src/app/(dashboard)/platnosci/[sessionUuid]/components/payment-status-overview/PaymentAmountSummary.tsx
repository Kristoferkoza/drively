import { formatMoney } from '@/lib/formatters/money';
import type { PaymentCheckoutSession } from '@/lib/payments/schemas';

interface PaymentAmountSummaryProps {
    session: PaymentCheckoutSession;
}

type PaymentAmountTile = {
    label: string;
    value: string;
};

const getPaymentAmountTiles = (
    session: PaymentCheckoutSession,
): PaymentAmountTile[] => [
    {
        label: 'Kwota płatności',
        value: formatMoney(session.amount, { currency: session.currency }),
    },
    {
        label: 'Rabat',
        value: formatMoney(session.promotionDiscountAmount, {
            currency: session.currency,
        }),
    },
    {
        label: 'Zwrócono',
        value: formatMoney(session.refundedAmount, {
            currency: session.currency,
        }),
    },
];

export const PaymentAmountSummary = ({
    session,
}: PaymentAmountSummaryProps) => (
    <div className="grid gap-3 sm:grid-cols-3">
        {getPaymentAmountTiles(session).map((tile) => (
            <div key={tile.label} className="rounded-lg border p-4">
                <p className="text-muted-foreground text-sm">{tile.label}</p>
                <p className="text-xl font-bold">{tile.value}</p>
            </div>
        ))}
    </div>
);
