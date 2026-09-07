import { Banknote, Clock3, Landmark, ReceiptText } from 'lucide-react';

import { EntitySummaryCards } from '@/components/entity';

import { BRAND_NAME } from '@/lib/brand';
import { formatMoney } from '@/lib/formatters/money';

import type { FinanceSettlement } from '../../lib/schemas';

interface SettlementSummaryCardsProps {
    settlement: FinanceSettlement;
}

export const SettlementSummaryCards = ({
    settlement,
}: SettlementSummaryCardsProps) => (
    <EntitySummaryCards
        items={[
            {
                icon: Clock3,
                label: 'Oczekujące',
                value: formatMoney(settlement.providerPendingAmount, {
                    currency: settlement.currency,
                }),
                helper: 'Środki szkoły oczekujące na najbliższą wypłatę.',
            },
            {
                icon: Landmark,
                label: 'Zaplanowane wypłaty',
                value: formatMoney(settlement.providerScheduledAmount, {
                    currency: settlement.currency,
                }),
                helper: 'Kwota ujęta w zaplanowanych rozliczeniach.',
            },
            {
                icon: Banknote,
                label: 'Wypłacone',
                value: formatMoney(settlement.providerPaidAmount, {
                    currency: settlement.currency,
                }),
                helper: 'Suma rozliczeń oznaczonych jako wypłacone.',
            },
            {
                icon: ReceiptText,
                label: 'Koszt obsługi płatności',
                value: formatMoney(settlement.providerFeeAmount, {
                    currency: settlement.currency,
                }),
                helper: `Koszt obsługi płatności oddzielony od prowizji ${BRAND_NAME}.`,
            },
            {
                icon: ReceiptText,
                label: `Prowizja ${BRAND_NAME}`,
                value: formatMoney(settlement.platformFeeAmount, {
                    currency: settlement.currency,
                }),
                helper: `Suma prowizji z transakcji rozliczonych przez operatora płatności. Kursy opłacone poza ${BRAND_NAME} tu nie wchodzą.`,
            },
        ]}
    />
);
