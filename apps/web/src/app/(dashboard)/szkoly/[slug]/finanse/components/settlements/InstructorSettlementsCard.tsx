import { Wallet } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { StaticTable, createColumn } from '@/components/static-table';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { formatMoney } from '@/lib/formatters/money';
import { formatPracticeHours } from '@/lib/formatters/number';

import type { InstructorSettlements } from '../../lib/instructorSettlementSchemas';

type SettlementRow = InstructorSettlements['rows'][number];

/**
 * Hours arrive as a decimal string from the backend (`"13.50"`), and printing
 * it as it came put an English decimal point and two dead zeros in a Polish
 * settlement table. Hours are spelled one way here (L26-KON-01).
 */
const formatSettlementHours = (hours: string): string => {
    const value = Number(hours);
    return Number.isFinite(value)
        ? formatPracticeHours(value)
        : `${hours} godz.`;
};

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
        cell: (row) => formatSettlementHours(row.hours),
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
        <Card>
            <CardHeader>
                <CardTitle>Rozliczenie instruktorów</CardTitle>
                <CardDescription>
                    Zrealizowane jazdy od{' '}
                    <DateTime date={settlements.dateFrom} format="date" /> do{' '}
                    <DateTime date={settlements.dateTo} format="date" />.
                </CardDescription>
                <CardAction>
                    <Badge variant="secondary" className="tabular-nums">
                        Razem: {formatSettlementHours(settlements.totalHours)}
                        {settlements.showAmounts &&
                        settlements.totalAmount !== null
                            ? ` · ${formatMoney(settlements.totalAmount)}`
                            : ''}
                    </Badge>
                </CardAction>
            </CardHeader>
            <CardContent>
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
            </CardContent>
        </Card>
    );
};
