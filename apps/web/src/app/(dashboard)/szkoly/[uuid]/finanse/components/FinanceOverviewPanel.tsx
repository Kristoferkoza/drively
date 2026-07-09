import type { FinanceOverview } from '../lib/schemas';
import { FinanceCategoryTotals } from './FinanceCategoryTotals';
import { FinanceSettlementCard } from './FinanceSettlementCard';
import { FinanceSummaryCards } from './FinanceSummaryCards';
import { FinancesChartLazy } from './FinancesChartLazy';

interface FinanceOverviewPanelProps {
    finances: FinanceOverview;
    schoolUuid: string;
}

export const FinanceOverviewPanel = ({
    finances,
    schoolUuid,
}: FinanceOverviewPanelProps) => (
    <div className="space-y-6">
        <FinanceSummaryCards summary={finances.summary} />
        <FinanceSettlementCard
            settlement={finances.settlement}
            schoolUuid={schoolUuid}
        />

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(24rem,0.65fr)]">
            <div className="bg-card rounded-lg border p-4">
                <h2 className="font-archivo text-lg font-bold tracking-tight">
                    Przychód miesięczny
                </h2>
                <FinancesChartLazy income={finances.monthlyRevenue} />
            </div>
            <FinanceCategoryTotals totals={finances.categoryTotals} />
        </div>
    </div>
);
