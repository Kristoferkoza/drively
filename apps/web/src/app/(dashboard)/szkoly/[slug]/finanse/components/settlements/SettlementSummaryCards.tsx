import {
    Banknote,
    Clock3,
    Landmark,
    ReceiptText,
    RotateCcw,
    Scale,
} from 'lucide-react';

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
                helper:
                    settlement.refundedAfterPayoutAmount > 0
                        ? `Środki szkoły oczekujące na najbliższą wypłatę, po odjęciu zwrotów transakcji już wypłaconych (${formatMoney(
                              settlement.refundedAfterPayoutAmount,
                              { currency: settlement.currency },
                          )}).`
                        : 'Środki szkoły oczekujące na najbliższą wypłatę.',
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
            ...(settlement.operatorDifferenceAmount !== 0
                ? [
                      {
                          icon: Scale,
                          label: 'Różnica z raportem operatora',
                          value: formatMoney(
                              settlement.operatorDifferenceAmount,
                              { currency: settlement.currency },
                          ),
                          helper: 'Transakcje objęte wypłatami minus kwoty wypłat z raportu operatora.',
                      },
                  ]
                : []),
            ...(settlement.owedToPlatformAmount > 0
                ? [
                      {
                          icon: RotateCcw,
                          label: `Do zwrotu na rzecz ${BRAND_NAME}`,
                          value: formatMoney(settlement.owedToPlatformAmount, {
                              currency: settlement.currency,
                          }),
                          helper: 'Zwroty przewyższyły wpływy, które czekają na wypłatę.',
                      },
                  ]
                : []),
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
