import { Wallet } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { StaticTable, createColumn } from '@/components/static-table';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';

import { formatMoney } from '@/lib/formatters/money';

import type { InstructorSettlements } from '../../lib/instructorSettlementSchemas';

type SettlementRow = InstructorSettlements['rows'][number];

const baseColumns = [
    createColumn<SettlementRow>({
        header: 'Instruktor',
        role: 'title',
        cell: (row) => row.instructorName,
        cellClassName: 'font-bold',
    }),
    createColumn<SettlementRow>({
        header: 'Jazdy',
        cell: (row) => row.lessonCount,
        cellClassName: 'tabular-nums',
    }),
    createColumn<SettlementRow>({
        header: 'Godziny',
        cell: (row) => `${row.hours} h`,
        cellClassName: 'tabular-nums',
    }),
];

// Money columns exist only when the backend says this reader may see them: an
// instructor gets hours, the office gets hours and amounts.
const amountColumns = [
    createColumn<SettlementRow>({
        header: 'Stawka',
        cell: (row) =>
            row.hourlyRate !== null ? `${formatMoney(row.hourlyRate)}/h` : '—',
        cellClassName: 'tabular-nums',
    }),
    createColumn<SettlementRow>({
        header: 'Do wypłaty',
        // The backend says which of the two reasons an amount is absent, and
        // they are not the same sentence (L26-HYG-07). `rateMissing` is
        // `show_amounts and not rate`, so a reader who may not see money gets a
        // null amount with `rateMissing: false` - their school may have agreed a
        // rate perfectly well. Deriving this from `amount === null` told them
        // the rate was missing, which is a claim about the school rather than
        // about what this reader is allowed to see.
        cell: (row) => {
            if (row.rateMissing) {
                return (
                    <span className="text-muted-foreground text-xs">
                        Brak ustalonej stawki
                    </span>
                );
            }
            return row.amount !== null ? formatMoney(row.amount) : '—';
        },
        cellClassName: 'tabular-nums',
    }),
];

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

    const columns = settlements.showAmounts
        ? [...baseColumns, ...amountColumns]
        : baseColumns;

    return (
        <div className="bg-card space-y-3 rounded-lg border p-4">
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
                <Badge variant="secondary" className="tabular-nums">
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
                <StaticTable
                    data={settlements.rows}
                    columns={columns}
                    caption="Godziny i należności instruktorów"
                    getRowKey={(row) => row.instructorUuid}
                />
            )}
        </div>
    );
};
