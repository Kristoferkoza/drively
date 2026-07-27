import { Banknote, CheckCircle2, Clock3, Landmark } from 'lucide-react';

import { formatMoney } from '@/lib/formatters/money';

import type { FinanceSettlement } from '../../lib/schemas';

interface SettlementMetricGridProps {
    settlement: FinanceSettlement;
}

const SettlementMetric = ({
    icon: Icon,
    label,
    value,
}: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    value: string;
}) => (
    <div className="rounded-none border p-4">
        <div className="text-muted-foreground flex items-center gap-2 text-sm">
            <Icon className="size-4" aria-hidden="true" />
            {label}
        </div>
        <p className="mt-2 text-2xl font-bold tabular-nums">{value}</p>
    </div>
);

export const SettlementMetricGrid = ({
    settlement,
}: SettlementMetricGridProps) => (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <SettlementMetric
            icon={Clock3}
            label="Oczekujące"
            value={formatMoney(settlement.providerPendingAmount, {
                currency: settlement.currency,
            })}
        />
        <SettlementMetric
            icon={Landmark}
            label="Zaplanowane"
            value={formatMoney(settlement.providerScheduledAmount, {
                currency: settlement.currency,
            })}
        />
        <SettlementMetric
            icon={CheckCircle2}
            label="Wypłacone"
            value={formatMoney(settlement.providerPaidAmount, {
                currency: settlement.currency,
            })}
        />
        <SettlementMetric
            icon={Banknote}
            label="Sprzedaż brutto"
            value={formatMoney(settlement.grossAmount, {
                currency: settlement.currency,
            })}
        />
    </div>
);
