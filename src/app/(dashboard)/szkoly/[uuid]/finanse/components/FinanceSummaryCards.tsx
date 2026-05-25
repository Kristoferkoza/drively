import { AlertTriangle, CheckCircle2, TrendingUp, WalletCards } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatPriceWithCurrency } from '@/utils/price';

import type { FinanceOverview } from '../lib/schemas';

interface FinanceSummaryCardsProps {
    summary: FinanceOverview['summary'];
}

export const FinanceSummaryCards = ({ summary }: FinanceSummaryCardsProps) => {
    const cards = [
        {
            label: 'Przychód w tym miesiącu',
            value: formatPriceWithCurrency(summary.monthlyRevenue),
            icon: TrendingUp,
        },
        {
            label: 'Przychód łącznie',
            value: formatPriceWithCurrency(summary.totalRevenue),
            icon: WalletCards,
        },
        {
            label: 'Zaległości',
            value: formatPriceWithCurrency(summary.outstandingAmount),
            icon: AlertTriangle,
        },
        {
            label: 'Opłacone kursy',
            value: String(summary.paidCount),
            helper: `${summary.overdueCount} z zaległością`,
            icon: CheckCircle2,
        },
    ];

    return (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {cards.map(({ label, value, helper, icon: Icon }) => (
                <Card key={label}>
                    <CardHeader className="flex flex-row items-center justify-between gap-3 pb-2">
                        <CardTitle className="text-muted-foreground text-sm font-medium">
                            {label}
                        </CardTitle>
                        <Icon className="text-muted-foreground size-5" aria-hidden="true" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold tabular-nums">{value}</div>
                        {helper && (
                            <p className="text-muted-foreground mt-1 text-sm">{helper}</p>
                        )}
                    </CardContent>
                </Card>
            ))}
        </div>
    );
};
