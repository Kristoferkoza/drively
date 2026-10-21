import { ReceiptText } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { isModuleEnabled } from '@/lib/feature-flags';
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
            <CardTitle>Przychód według kategorii</CardTitle>
        </CardHeader>
        <CardContent>
            {totals.length === 0 ? (
                <EmptyState
                    icon={ReceiptText}
                    title="Brak danych finansowych"
                    // `finanse/page.tsx` calls `getSchoolFinances` with no search
                    // params, so this card is never filtered and the old copy
                    // blamed a filter that cannot exist here.
                    description="Podział na kategorie pojawi się po pierwszej zaksięgowanej płatności."
                    variant="inline"
                />
            ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-3">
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
                                {isModuleEnabled('marketplace') && (
                                    <>
                                        <p className="text-muted-foreground text-sm">
                                            Prowizja:{' '}
                                            {formatMoney(
                                                item.platformFeeAmount,
                                            )}
                                        </p>
                                        <p className="text-muted-foreground text-sm">
                                            Koszt obsługi płatności:{' '}
                                            {formatMoney(
                                                item.providerFeeAmount,
                                            )}
                                        </p>
                                    </>
                                )}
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
