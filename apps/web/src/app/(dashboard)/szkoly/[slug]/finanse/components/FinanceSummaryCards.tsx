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

// These totals cover course payments, including ones the school recorded itself.
// The settlement widget counts the marketplace transactions the provider settled,
// so the two commission figures legitimately differ and each names its scope.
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
                    ? `Z opłaconych kursów: ${formatMoney(summary.totalPlatformFeeAmount)} prowizji ${BRAND_NAME}, ${formatMoney(summary.totalProviderFeeAmount)} kosztów płatności`
                    : 'Wpłaty po odjęciu zwrotów i kosztów transakcji',
            },
            {
                icon: AlertTriangle,
                label: 'Zaległości',
                value: formatMoney(summary.outstandingAmount),
                helper: 'Kursy bez potwierdzonej wpłaty i kwoty zwrócone kursantom',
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
