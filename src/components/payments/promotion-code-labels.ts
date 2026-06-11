import { formatDateTime } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import type { PaymentPromotionCodePreview } from '@/lib/payments/schemas';

type PromotionCodeRestrictions = PaymentPromotionCodePreview['restrictions'];

interface BuildPromotionRestrictionLabelsOptions {
    restrictions: PromotionCodeRestrictions;
    currency: string;
    maxRedemptionsLabel?: string;
}

export const buildPromotionRestrictionLabels = ({
    restrictions,
    currency,
    maxRedemptionsLabel = 'Limit globalny',
}: BuildPromotionRestrictionLabelsOptions) => {
    const labels: string[] = [];

    if (restrictions.minimumAmount > 0) {
        labels.push(
            `Minimalna kwota: ${formatMoney(restrictions.minimumAmount, {
                currency,
            })}`,
        );
    }

    if (restrictions.appliesToPriceLabel) {
        labels.push(`Plan: ${restrictions.appliesToPriceLabel}`);
    } else if (restrictions.appliesToProductName) {
        labels.push(`Produkt: ${restrictions.appliesToProductName}`);
    } else if (restrictions.appliesToProductType) {
        labels.push(`Typ produktu: ${restrictions.appliesToProductType}`);
    }

    if (restrictions.endsAt) {
        labels.push(`Ważny do: ${formatDateTime(restrictions.endsAt)}`);
    }

    if (restrictions.maxRedemptionsPerUser > 0) {
        labels.push(
            `Limit na użytkownika: ${restrictions.maxRedemptionsPerUser}`,
        );
    }

    if (restrictions.maxRedemptions != null) {
        labels.push(`${maxRedemptionsLabel}: ${restrictions.maxRedemptions}`);
    }

    return labels;
};
