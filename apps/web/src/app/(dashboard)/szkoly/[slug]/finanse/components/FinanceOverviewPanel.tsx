import { ChartColumn } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { isModuleEnabled } from '@/lib/feature-flags';

import { hasRecordedRevenue } from '../../shared/lib/empty-states';
import type { FinanceOverview } from '../lib/schemas';
import { FinanceCategoryTotals } from './FinanceCategoryTotals';
import { FinanceSettlementCard } from './FinanceSettlementCard';
import { FinanceSummaryCards } from './FinanceSummaryCards';
import { FinancesChartLazy } from './FinancesChartLazy';

interface FinanceOverviewPanelProps {
    finances: FinanceOverview;
    schoolSlug: string;
}

export const FinanceOverviewPanel = ({
    finances,
    schoolSlug,
}: FinanceOverviewPanelProps) => (
    <div className="space-y-6">
        <FinanceSummaryCards summary={finances.summary} />
        {isModuleEnabled('marketplace') && (
            <FinanceSettlementCard
                settlement={finances.settlement}
                schoolSlug={schoolSlug}
            />
        )}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(24rem,0.65fr)]">
            <Card>
                <CardHeader>
                    <CardTitle>Przychód miesięczny</CardTitle>
                </CardHeader>
                <CardContent>
                    {hasRecordedRevenue(finances.monthlyRevenue) ? (
                        <FinancesChartLazy income={finances.monthlyRevenue} />
                    ) : (
                        <EmptyState
                            icon={ChartColumn}
                            title="Brak przychodu"
                            description="Wykres przychodu pojawi się po pierwszej zaksięgowanej płatności."
                            variant="inline"
                        />
                    )}
                </CardContent>
            </Card>
            <FinanceCategoryTotals totals={finances.categoryTotals} />
        </div>
    </div>
);
