import { PaymentCheckoutButton } from '@/components/payments/PaymentCheckoutButton';

import { formatMoney } from '@/lib/formatters/money';
import type { PaymentPrice } from '@/lib/payments/schemas';

import { getPlanDescription } from './planHelpers';

interface TheoryPlanCardProps {
    buttonLabel?: string;
    price: PaymentPrice;
    showDescription?: boolean;
    variant?: 'default' | 'outline';
}

export const TheoryPlanCard = ({
    buttonLabel = 'Wybierz',
    price,
    showDescription = true,
    variant,
}: TheoryPlanCardProps) => (
    <div className="flex flex-col gap-3 rounded-lg border p-4">
        <div className="space-y-1">
            <p className="font-bold">{price.label}</p>
            {showDescription && (
                <p className="text-muted-foreground text-sm">
                    {getPlanDescription(price)}
                </p>
            )}
        </div>
        <p className="text-2xl font-bold">
            {formatMoney(price.amount, { currency: price.currency })}
        </p>
        <PaymentCheckoutButton
            priceCode={price.code}
            size="sm"
            variant={variant}
        >
            {buttonLabel}
        </PaymentCheckoutButton>
    </div>
);
