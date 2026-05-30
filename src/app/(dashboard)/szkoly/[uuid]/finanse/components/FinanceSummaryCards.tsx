import {
    AlertTriangle,
    CheckCircle2,
    TrendingUp,
    WalletCards,
} from 'lucide-react';

import { EntitySummaryCards } from '@/components/entity';

import { formatPriceWithCurrency } from '@/utils/price';

import type { FinanceOverview } from '../lib/schemas';

interface FinanceSummaryCardsProps {
    summary: FinanceOverview['summary'];
}

export const FinanceSummaryCards = ({ summary }: FinanceSummaryCardsProps) => (
    <EntitySummaryCards
        items={[
            {
                icon: TrendingUp,
                label: 'Przychód w tym miesiącu',
                value: formatPriceWithCurrency(summary.monthlyRevenue),
            },
            {
                icon: WalletCards,
                label: 'Przychód łącznie',
                value: formatPriceWithCurrency(summary.totalRevenue),
            },
            {
                icon: AlertTriangle,
                label: 'Zaległości',
                value: formatPriceWithCurrency(summary.outstandingAmount),
            },
            {
                icon: CheckCircle2,
                label: 'Opłacone kursy',
                value: String(summary.paidCount),
                helper: `${summary.overdueCount} z zaległością`,
            },
        ]}
    />
);
