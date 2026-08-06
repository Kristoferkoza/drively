import { BadgePercent } from 'lucide-react';

import { buildPromotionRestrictionLabels } from '@/components/payments/promotion-code-labels';

import { formatMoney } from '@/lib/formatters/money';
import { getPaymentPromotionRedemptionStatusLabel } from '@/lib/payments/labels';
import type { PaymentCheckoutSession } from '@/lib/payments/schemas';

import { PaymentResultInfoItem } from './PaymentResultInfoItem';
import { PaymentSectionCard } from './PaymentSectionCard';

const promotionDiscountTypeLabels = {
    NONE: 'Bonus bez rabatu kwotowego',
    PERCENTAGE: 'Rabat procentowy',
    FIXED_AMOUNT: 'Rabat kwotowy',
} as const satisfies Record<
    PaymentCheckoutSession['promotionCodeSnapshot']['discountType'],
    string
>;

interface PaymentPromotionDetailsProps {
    session: PaymentCheckoutSession;
}

export const PaymentPromotionDetails = ({
    session,
}: PaymentPromotionDetailsProps) => {
    if (!session.promotionCode) return null;

    const restrictionLabels = buildPromotionRestrictionLabels({
        restrictions: session.promotionCodeSnapshot.restrictions,
        currency: session.currency,
        maxRedemptionsLabel: 'Limit wszystkich użyć',
    });
    const bonusLabel = session.promotionCodeSnapshot.bonusEntitlementLabel;

    return (
        <PaymentSectionCard
            icon={BadgePercent}
            title="Promocja"
            description="Kod promocyjny obniżył kwotę płatności albo dodał bonusowy dostęp."
            contentClassName="grid gap-3 text-sm sm:grid-cols-3"
        >
            <PaymentResultInfoItem
                label="Kwota przed rabatem"
                value={formatMoney(session.originalAmount, {
                    currency: session.currency,
                })}
            />
            <PaymentResultInfoItem
                label="Rabat"
                value={formatMoney(session.promotionDiscountAmount, {
                    currency: session.currency,
                })}
            />
            <PaymentResultInfoItem
                label="Kod"
                value={
                    session.promotionCodeSnapshot.name || session.promotionCode
                }
                description={[
                    promotionDiscountTypeLabels[
                        session.promotionCodeSnapshot.discountType
                    ],
                    bonusLabel ? `bonus: ${bonusLabel}` : '',
                ]
                    .filter(Boolean)
                    .join(' · ')}
            />

            {restrictionLabels.length > 0 && (
                <div className="space-y-1 sm:col-span-3">
                    <p className="font-bold">Warunki kodu</p>
                    <ul className="text-muted-foreground list-disc space-y-1 pl-4">
                        {restrictionLabels.map((label) => (
                            <li key={label}>{label}</li>
                        ))}
                    </ul>
                </div>
            )}

            {session.promotionRedemptions.map((redemption) => (
                <p
                    key={redemption.uuid}
                    className="text-muted-foreground sm:col-span-3"
                >
                    Realizacja:{' '}
                    {getPaymentPromotionRedemptionStatusLabel(
                        redemption.status,
                    )}
                    {redemption.bonusEntitlementUuid
                        ? ' · bonusowy dostęp został nadany'
                        : ''}
                </p>
            ))}
        </PaymentSectionCard>
    );
};
