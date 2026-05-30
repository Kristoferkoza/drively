import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatPriceWithCurrency } from '@/utils/price';

import type { FinanceCategoryTotal } from '../lib/schemas';

interface FinanceCategoryTotalsProps {
    totals: FinanceCategoryTotal[];
}

export const FinanceCategoryTotals = ({
    totals,
}: FinanceCategoryTotalsProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Przychód per kategoria</CardTitle>
        </CardHeader>
        <CardContent>
            {totals.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                    Brak danych finansowych dla wybranych filtrów.
                </p>
            ) : (
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {totals.map((item) => (
                        <div
                            key={item.category}
                            className="rounded-lg border p-4"
                        >
                            <div className="flex items-center justify-between gap-3">
                                <Badge showIcon={false}>{item.category}</Badge>
                                <span className="text-muted-foreground text-sm">
                                    {item.paymentsCount} płatn.
                                </span>
                            </div>
                            <div className="mt-3 space-y-1">
                                <p className="text-lg font-bold tabular-nums">
                                    {formatPriceWithCurrency(item.revenue)}
                                </p>
                                <p className="text-muted-foreground text-sm">
                                    Zaległości:{' '}
                                    {formatPriceWithCurrency(
                                        item.outstandingAmount,
                                    )}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </CardContent>
    </Card>
);
