import { Banknote, CheckCircle2, Clock3, Landmark } from 'lucide-react';

import { MetricTile } from '@/components/metrics';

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
