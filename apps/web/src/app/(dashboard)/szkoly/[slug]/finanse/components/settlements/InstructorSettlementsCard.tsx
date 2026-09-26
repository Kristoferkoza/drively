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

import {
    describeSettlementTotalAmount,
    type InstructorSettlements,
} from '../../lib/schemas/instructor-settlement';

type SettlementRow = InstructorSettlements['rows'][number];

/** Hours arrive as a decimal string, and printing it raw put an English point in a Polish table. */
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
        // The backend says which of the two reasons an amount is absent.
        // `rateMissing` is `show_amounts and not rate`, so deriving it from
        // `amount === null` claimed a missing rate to a reader who may not see money.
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

/** A missing rate is stated, not shown as zero: no rate agreed and owing nothing differ. */
export const InstructorSettlementsCard = ({
    settlements,
}: {
    settlements: InstructorSettlements | null;
}) => {
    if (!settlements) return null;

    const columns = settlements.showAmounts
        ? [...baseColumns, ...amountColumns]
        : baseColumns;
    const totalAmount = describeSettlementTotalAmount(settlements);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Rozliczenie instruktorów</CardTitle>
                <CardDescription>
                    Zrealizowane jazdy od{' '}
                    <DateTime date={settlements.dateFrom} format="date" /> do{' '}
                    <DateTime date={settlements.dateTo} format="date" />.
                    {totalAmount.note && ` ${totalAmount.note}`}
                </CardDescription>
                <CardAction>
                    <Badge variant="secondary" className="tabular-nums">
                        Razem: {formatSettlementHours(settlements.totalHours)}
                        {totalAmount.amount ? ` · ${totalAmount.amount}` : ''}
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
