import {
    Banknote,
    CheckCircle2,
    Clock3,
    Landmark,
    RotateCcw,
    Scale,
} from 'lucide-react';

import { MetricTile } from '@/components/metrics';

import { BRAND_NAME } from '@/lib/brand';
import { formatMoney } from '@/lib/formatters/money';

import type { FinanceSettlement } from '../../lib/schemas';

interface SettlementMetricGridProps {
    settlement: FinanceSettlement;
}

export const SettlementMetricGrid = ({
    settlement,
}: SettlementMetricGridProps) => (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <MetricTile
            variant="bordered"
            icon={Clock3}
            label="Oczekujące"
            valueClassName="text-2xl font-bold"
            value={formatMoney(settlement.providerPendingAmount, {
                currency: settlement.currency,
            })}
            helper={
                settlement.refundedAfterPayoutAmount > 0
                    ? `Po odjęciu zwrotów transakcji już wypłaconych: ${formatMoney(
                          settlement.refundedAfterPayoutAmount,
                          { currency: settlement.currency },
                      )}`
                    : undefined
            }
        />
        <MetricTile
            variant="bordered"
            icon={Landmark}
            label="Zaplanowane"
            valueClassName="text-2xl font-bold"
            value={formatMoney(settlement.providerScheduledAmount, {
                currency: settlement.currency,
            })}
        />
        <MetricTile
            variant="bordered"
            icon={CheckCircle2}
            label="Wypłacone"
            valueClassName="text-2xl font-bold"
            value={formatMoney(settlement.providerPaidAmount, {
                currency: settlement.currency,
            })}
        />
        {settlement.operatorDifferenceAmount !== 0 ? (
            <MetricTile
                variant="bordered"
                icon={Scale}
                label="Różnica z raportem operatora"
                valueClassName="text-2xl font-bold"
                value={formatMoney(settlement.operatorDifferenceAmount, {
                    currency: settlement.currency,
                })}
                helper="Transakcje objęte wypłatami minus kwoty wypłat z raportu operatora."
            />
        ) : null}
        {settlement.owedToPlatformAmount > 0 ? (
            <MetricTile
                variant="bordered"
                icon={RotateCcw}
                label={`Do zwrotu na rzecz ${BRAND_NAME}`}
                valueClassName="text-2xl font-bold"
                value={formatMoney(settlement.owedToPlatformAmount, {
                    currency: settlement.currency,
                })}
                helper="Zwroty przewyższyły wpływy, które czekają na wypłatę."
            />
        ) : null}
        <MetricTile
            variant="bordered"
            icon={Banknote}
            label="Sprzedaż brutto"
            valueClassName="text-2xl font-bold"
            value={formatMoney(settlement.grossAmount, {
                currency: settlement.currency,
            })}
        />
    </div>
);
