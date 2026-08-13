import { formatMoney } from '@/lib/formatters/money';
import type { PaymentCheckoutSession } from '@/lib/payments/schemas';

interface PaymentAmountSummaryProps {
    session: PaymentCheckoutSession;
}

export const PaymentAmountSummary = ({
    session,
}: PaymentAmountSummaryProps) => {
    // Absence is not the value zero: a plain successful payment with no discount
    // and no refund should not show two headline tiles reading 0,00 zł, so the
    // Rabat and Zwrócono tiles appear only when they carry an amount.
    const tiles = [
        {
            label: 'Kwota płatności',
            value: formatMoney(session.amount, { currency: session.currency }),
        },
    ];

    if (session.promotionDiscountAmount > 0) {
        tiles.push({
            label: 'Rabat',
            value: formatMoney(session.promotionDiscountAmount, {
                currency: session.currency,
            }),
        });
    }

    if (session.refundedAmount > 0) {
        tiles.push({
            label: 'Zwrócono',
            value: formatMoney(session.refundedAmount, {
                currency: session.currency,
            }),
        });
    }

    return (
        <div className="grid gap-3 sm:grid-cols-3">
            {tiles.map((tile) => (
                <div key={tile.label} className="rounded-none border p-4">
                    <p className="text-muted-foreground text-sm">
                        {tile.label}
                    </p>
                    {/* Amounts side by side, so the digits have to line up:
                        proportional figures make "1 199,00 zł" and "199,00 zł"
                        hard to compare, which is the whole job of this row. */}
                    <p className="text-xl font-bold tabular-nums">
                        {tile.value}
                    </p>
                </div>
            ))}
        </div>
    );
};
