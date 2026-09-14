import { formatMoney } from '@/lib/formatters/money';
import type { PaymentPromotionCodePreview } from '@/lib/payments/schemas';
import { formatDaysPl } from '@/utils/pluralize-pl';

import { buildPromotionRestrictionLabels } from './promotion-code-labels';

interface PaymentPromotionCodePreviewCardProps {
    preview: PaymentPromotionCodePreview;
}

export const PaymentPromotionCodePreviewCard = ({
    preview,
}: PaymentPromotionCodePreviewCardProps) => {
    const hasDiscount = preview.discountAmount > 0;
    const hasBonus = Boolean(preview.bonusEntitlementCode);
    const restrictionLabels = buildPromotionRestrictionLabels({
        restrictions: preview.restrictions,
        currency: preview.currency,
    });

    return (
        <div className="bg-muted/30 text-muted-foreground rounded-lg border p-3 text-xs">
            <p className="text-foreground font-bold">
                Kod {preview.code}: {preview.name}
            </p>
            {hasDiscount && (
                <p>
                    Rabat{' '}
                    {formatMoney(preview.discountAmount, {
                        currency: preview.currency,
                    })}
                    . Do zapłaty:{' '}
                    <span className="text-foreground font-bold">
                        {formatMoney(preview.finalAmount, {
                            currency: preview.currency,
                        })}
                    </span>{' '}
                    zamiast{' '}
                    {formatMoney(preview.originalAmount, {
                        currency: preview.currency,
                    })}
                    .
                </p>
            )}
            {hasBonus && (
                <p>
                    Bonus: {preview.bonusEntitlementLabel}
                    {preview.bonusDurationDays
                        ? ` na ${formatDaysPl(preview.bonusDurationDays)}`
                        : ' bez daty końca'}
                    .
                </p>
            )}
            {!hasDiscount && !hasBonus && (
                <p>Kod jest poprawny dla tej płatności.</p>
            )}
            {restrictionLabels.length > 0 && (
                <div className="mt-2 space-y-1">
                    <p className="text-foreground font-bold">Warunki kodu</p>
                    <ul className="list-disc space-y-1 pl-4">
                        {restrictionLabels.map((label) => (
                            <li key={label}>{label}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};
