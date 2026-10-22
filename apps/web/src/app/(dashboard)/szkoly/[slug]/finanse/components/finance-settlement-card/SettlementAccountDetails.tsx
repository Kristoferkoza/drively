import { Badge } from '@/components/ui/badge';

import { BRAND_NAME } from '@/lib/brand';
import { formatDate } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import {
    getPayoutStatusLabel,
    getSellerAccountStatusLabel,
    getSellerOnboardingLabel,
} from '@/lib/status/payments';

import type { FinanceSettlement } from '../../lib/schemas';
import { SettlementInfoItem } from './SettlementInfoItem';

interface SettlementAccountDetailsProps {
    settlement: FinanceSettlement;
}

export const SettlementAccountDetails = ({
    settlement,
}: SettlementAccountDetailsProps) => {
    const lastPayout = settlement.lastProviderPayout;
    // The settlements page reads this label mid-sentence, so it is lower case.
    const onboarding = getSellerOnboardingLabel(settlement.onboardingStatus);

    return (
        <div className="border-t pt-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <p className="font-bold">{settlement.sellerName}</p>
                    <p className="text-muted-foreground text-sm">
                        Konto rozliczeniowe szkoły. Płatności trafiają na konto
                        szkoły zgodnie z harmonogramem rozliczeń; {BRAND_NAME}{' '}
                        nie przechowuje środków szkoły na własnym rachunku.
                    </p>
                </div>
                <Badge className="w-fit" showIcon={false}>
                    {getSellerAccountStatusLabel(settlement.sellerStatus)}
                </Badge>
            </div>
            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-6">
                <SettlementInfoItem
                    label={`Prowizja ${BRAND_NAME}`}
                    value={formatMoney(settlement.platformFeeAmount, {
                        currency: settlement.currency,
                    })}
                />
                <SettlementInfoItem
                    label="Koszt obsługi płatności"
                    value={formatMoney(settlement.providerFeeAmount, {
                        currency: settlement.currency,
                    })}
                />
                <SettlementInfoItem
                    label={`Po prowizji ${BRAND_NAME}`}
                    value={formatMoney(settlement.sellerAmount, {
                        currency: settlement.currency,
                    })}
                />
                <SettlementInfoItem
                    label="Po kosztach obsługi płatności"
                    value={formatMoney(settlement.providerNetAmount, {
                        currency: settlement.currency,
                    })}
                />
                <SettlementInfoItem
                    label="Weryfikacja konta"
                    value={
                        onboarding.charAt(0).toUpperCase() + onboarding.slice(1)
                    }
                />
                <SettlementInfoItem
                    label="Ostatnia wypłata"
                    value={
                        lastPayout
                            ? `${getPayoutStatusLabel(
                                  lastPayout.status,
                              )} · ${formatDate(lastPayout.paidAt)}`
                            : 'Brak wypłat'
                    }
                />
            </div>
        </div>
    );
};
