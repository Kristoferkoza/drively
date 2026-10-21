import {
    AlertTriangle,
    CheckCircle2,
    Landmark,
    TrendingUp,
    WalletCards,
} from 'lucide-react';

import { EntitySummaryCards } from '@/components/entity';

import { BRAND_NAME } from '@/lib/brand';
import { isModuleEnabled } from '@/lib/feature-flags';
import { formatMoney } from '@/lib/formatters/money';

import type { FinanceOverview } from '../lib/schemas';

interface FinanceSummaryCardsProps {
    summary: FinanceOverview['summary'];
}

// Revenue is what the course settlement received, instalments the school recorded included;
// the amount owed and the commission come from checkout payments only. The settlement widget
// counts what the provider settled, so the two commission figures legitimately differ.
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
                helper: isModuleEnabled('marketplace')
                    ? `Z opłaconych kursów: ${formatMoney(summary.totalPlatformFeeAmount)} prowizji ${BRAND_NAME}, ${formatMoney(summary.totalProviderFeeAmount)} kosztów obsługi płatności`
                    : 'Wpłaty po odjęciu zwrotów i kosztów obsługi płatności',
            },
            {
                icon: AlertTriangle,
                label: 'Zaległości',
                value: formatMoney(summary.outstandingAmount),
                helper: 'Co zostało z cen kursów po ratach, wpłatach i zwrotach',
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
