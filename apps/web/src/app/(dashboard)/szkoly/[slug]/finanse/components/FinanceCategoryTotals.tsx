import { ReceiptText } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatMoney } from '@/lib/formatters/money';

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
                <EmptyState
                    icon={ReceiptText}
                    title="Brak danych finansowych"
                    description="Nie znaleziono danych finansowych dla wybranych filtrów."
                    variant="inline"
                />
            ) : (
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {totals.map((item) => (
                        <div
                            key={item.category}
                            className="rounded-none border p-4"
                        >
                            <div className="flex items-center justify-between gap-3">
                                <Badge showIcon={false}>{item.category}</Badge>
                                <span className="text-muted-foreground text-sm">
                                    {item.paymentsCount} płatn.
                                </span>
                            </div>
                            <div className="mt-3 space-y-1 tabular-nums">
                                <p className="text-lg font-bold tabular-nums">
                                    {formatMoney(item.revenue)}
                                </p>
                                <p className="text-muted-foreground text-sm">
                                    Należne szkole:{' '}
                                    {formatMoney(item.sellerAmount)}
                                </p>
                                <p className="text-muted-foreground text-sm">
                                    Prowizja:{' '}
                                    {formatMoney(item.platformFeeAmount)}
                                </p>
                                <p className="text-muted-foreground text-sm">
                                    Koszt płatności:{' '}
                                    {formatMoney(item.providerFeeAmount)}
                                </p>
                                <p className="text-muted-foreground text-sm">
                                    Zaległości:{' '}
                                    {formatMoney(item.outstandingAmount)}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </CardContent>
    </Card>
);
