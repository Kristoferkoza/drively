import {
    AlertTriangle,
    CheckCircle2,
    Landmark,
    TrendingUp,
    WalletCards,
} from 'lucide-react';

import { EntitySummaryCards } from '@/components/entity';

import { BRAND_NAME } from '@/lib/brand';
import { formatMoney } from '@/lib/formatters/money';

import type { FinanceOverview } from '../lib/schemas';

interface FinanceSummaryCardsProps {
    summary: FinanceOverview['summary'];
}

/**
 * The school's own view of course money.
 *
 * These totals cover **course payments**, including the ones the school
 * recorded itself. The settlement widget further down the same page counts a
 * different population, the marketplace transactions the provider settled,
 * so the two commission figures legitimately differ and each names its scope
 * rather than pretending to be the same number.
 */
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
                helper: `Z opłaconych kursów: ${formatMoney(summary.totalPlatformFeeAmount)} prowizji ${BRAND_NAME}, ${formatMoney(summary.totalProviderFeeAmount)} kosztów płatności`,
            },
            {
                icon: AlertTriangle,
                label: 'Zaległości',
                value: formatMoney(summary.outstandingAmount),
                helper: 'Kursy zapisane przez bramkę płatności, bez potwierdzonej wpłaty',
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
