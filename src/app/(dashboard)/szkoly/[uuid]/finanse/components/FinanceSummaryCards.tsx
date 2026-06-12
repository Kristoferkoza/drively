import {
    AlertTriangle,
    CheckCircle2,
    Landmark,
    TrendingUp,
    WalletCards,
} from 'lucide-react';

import { EntitySummaryCards } from '@/components/entity';

import { formatMoney } from '@/lib/formatters/money';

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
                value: formatMoney(summary.monthlyRevenue),
            },
            {
                icon: WalletCards,
                label: 'Przychód łącznie',
                value: formatMoney(summary.totalRevenue),
            },
            {
                icon: Landmark,
                label: 'Należne szkołom',
                value: formatMoney(summary.totalSellerAmount),
                helper: `${formatMoney(summary.totalPlatformFeeAmount)} prowizji · ${formatMoney(summary.totalProviderFeeAmount)} kosztów płatności`,
            },
            {
                icon: AlertTriangle,
                label: 'Zaległości',
                value: formatMoney(summary.outstandingAmount),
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
