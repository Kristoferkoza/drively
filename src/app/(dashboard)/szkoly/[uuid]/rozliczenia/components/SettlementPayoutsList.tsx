import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatDate, formatDateTime } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';

import {
    getFinancePayoutStatusLabel,
    getFinancePayoutStatusVariant,
} from '../../finanse/lib/settlement-labels';
import type { FinancePayout } from '../../finanse/lib/schemas';

interface SettlementPayoutsListProps {
    payouts: FinancePayout[];
    payoutsTotalCount: number;
}

export const SettlementPayoutsList = ({
    payouts,
    payoutsTotalCount,
}: SettlementPayoutsListProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Wypłaty dla szkoły</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
            {payouts.length === 0 ? (
                <div className="text-muted-foreground rounded-lg border border-dashed p-6 text-sm">
                    Nie ma jeszcze żadnych wypłat powiązanych z kontem szkoły.
                </div>
            ) : (
                payouts.map((payout) => (
                    <article
                        key={payout.uuid}
                        className="rounded-lg border p-4"
                    >
                        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="font-bold">
                                        {formatMoney(payout.payoutAmount, {
                                            currency: payout.currency,
                                        })}
                                    </h3>
                                    <Badge
                                        variant={getFinancePayoutStatusVariant(
                                            payout.status,
                                        )}
                                    >
                                        {getFinancePayoutStatusLabel(
                                            payout.status,
                                        )}
                                    </Badge>
                                </div>
                                <p className="text-muted-foreground text-sm">
                                    Okres: {formatDate(payout.periodStart)} –{' '}
                                    {formatDate(payout.periodEnd)}
                                </p>
                                {payout.payoutReference && (
                                    <p className="text-muted-foreground text-sm">
                                        Numer rozliczenia:{' '}
                                        <span className="text-foreground font-bold">
                                            {payout.payoutReference}
                                        </span>
                                    </p>
                                )}
                                {payout.notes && (
                                    <p className="text-muted-foreground text-sm">
                                        {payout.notes}
                                    </p>
                                )}
                            </div>
                            <div className="space-y-1 text-sm md:text-right">
                                <p>
                                    Zaplanowano:{' '}
                                    <span className="font-bold">
                                        {formatDateTime(payout.scheduledAt)}
                                    </span>
                                </p>
                                <p>
                                    Wypłacono:{' '}
                                    <span className="font-bold">
                                        {formatDateTime(payout.paidAt)}
                                    </span>
                                </p>
                            </div>
                        </div>
                    </article>
                ))
            )}
            {payoutsTotalCount > payouts.length && (
                <p className="text-muted-foreground text-sm">
                    Pokazano {payouts.length} z {payoutsTotalCount} wypłat.
                </p>
            )}
        </CardContent>
    </Card>
);
