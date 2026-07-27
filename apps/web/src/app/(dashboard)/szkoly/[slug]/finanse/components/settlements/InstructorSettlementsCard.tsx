import { Wallet } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';

import { formatMoney } from '@/lib/formatters/money';

import type { InstructorSettlements } from '../../lib/instructorSettlementSchemas';

/**
 * Hours worked per instructor, and what they add up to (L26-FIN-03).
 *
 * Money appears only when the backend says this reader may see it. A missing
 * rate is stated as missing rather than shown as zero: "we have not agreed a
 * rate" and "we owe nothing" are different claims.
 */
export const InstructorSettlementsCard = ({
    settlements,
}: {
    settlements: InstructorSettlements | null;
}) => {
    if (!settlements) return null;

    return (
        <div className="bg-card space-y-3 rounded-sm border p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                    <h2 className="font-heading text-sm font-bold">
                        Rozliczenie instruktorów
                    </h2>
                    <p className="text-muted-foreground text-xs">
                        Zrealizowane jazdy od{' '}
                        <DateTime date={settlements.dateFrom} format="date" />{' '}
                        do <DateTime date={settlements.dateTo} format="date" />.
                    </p>
                </div>
                <Badge variant="secondary">
                    Razem: {settlements.totalHours} h
                    {settlements.showAmounts && settlements.totalAmount !== null
                        ? ` · ${formatMoney(settlements.totalAmount)}`
                        : ''}
                </Badge>
            </div>

            {settlements.rows.length === 0 ? (
                <EmptyState
                    icon={Wallet}
                    title="Brak zrealizowanych jazd w tym okresie"
                    description="Rozliczenie obejmuje jazdy zakończone, nie zaplanowane."
                    variant="inline"
                />
            ) : (
                <table className="w-full border-collapse text-sm tabular-nums">
                    <caption className="sr-only">
                        Godziny i należności instruktorów
                    </caption>
                    <thead>
                        <tr>
                            <th scope="col" className="border p-2 text-left">
                                Instruktor
                            </th>
                            <th scope="col" className="border p-2 text-left">
                                Jazdy
                            </th>
                            <th scope="col" className="border p-2 text-left">
                                Godziny
                            </th>
                            {settlements.showAmounts && (
                                <>
                                    <th
                                        scope="col"
                                        className="border p-2 text-left"
                                    >
                                        Stawka
                                    </th>
                                    <th
                                        scope="col"
                                        className="border p-2 text-left"
                                    >
                                        Do wypłaty
                                    </th>
                                </>
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {settlements.rows.map((row) => (
                            <tr key={row.instructorUuid}>
                                <td className="border p-2">
                                    {row.instructorName}
                                </td>
                                <td className="border p-2">
                                    {row.lessonCount}
                                </td>
                                <td className="border p-2">{row.hours} h</td>
                                {settlements.showAmounts && (
                                    <>
                                        <td className="border p-2">
                                            {row.hourlyRate !== null
                                                ? `${formatMoney(row.hourlyRate)}/h`
                                                : '—'}
                                        </td>
                                        <td className="border p-2">
                                            {row.amount !== null ? (
                                                formatMoney(row.amount)
                                            ) : (
                                                <span className="text-muted-foreground text-xs">
                                                    Brak ustalonej stawki
                                                </span>
                                            )}
                                        </td>
                                    </>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
};
