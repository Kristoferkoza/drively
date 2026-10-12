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
import { InstructorRateDialog } from './InstructorRateDialog';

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
const getAmountColumns = (schoolSlug: string, canManageFinances: boolean) => [
    createColumn<SettlementRow>({
        header: 'Stawka',
        cell: (row) => (
            <span className="inline-flex flex-wrap items-center gap-2">
                {row.hourlyRate !== null
                    ? `${formatMoney(row.hourlyRate)}/h`
                    : '—'}
                {canManageFinances && (
                    <InstructorRateDialog
                        schoolSlug={schoolSlug}
                        instructorUuid={row.instructorUuid}
                        instructorName={row.instructorName}
                        hourlyRate={row.hourlyRate}
                        triggerLabel={
                            row.hourlyRate !== null ? 'Zmień' : 'Ustaw stawkę'
                        }
                    />
                )}
            </span>
        ),
        cellClassName: 'tabular-nums',
    }),
    createColumn<SettlementRow>({
        header: 'Do wypłaty',
        // A missing rate is said once under the table, not in every row.
        cell: (row) => (row.amount !== null ? formatMoney(row.amount) : '—'),
        cellClassName: 'tabular-nums',
    }),
];

/** A missing rate is stated, not shown as zero: no rate agreed and owing nothing differ. */
export const InstructorSettlementsCard = ({
    settlements,
    schoolSlug,
    canManageFinances,
}: {
    settlements: InstructorSettlements | null;
    schoolSlug: string;
    canManageFinances: boolean;
}) => {
    if (!settlements) return null;

    const columns = settlements.showAmounts
        ? [...baseColumns, ...getAmountColumns(schoolSlug, canManageFinances)]
        : baseColumns;
    const totalAmount = describeSettlementTotalAmount(settlements);
    const firstUnpriced = settlements.rows.find((row) => row.rateMissing);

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
                    <div className="space-y-3">
                        <StaticTable
                            data={settlements.rows}
                            columns={columns}
                            caption="Godziny i należności instruktorów"
                            getRowKey={(row) => row.instructorUuid}
                        />
                        {/* Said once, with the way to fix it, instead of in every row. */}
                        {totalAmount.note && (
                            <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-sm">
                                {totalAmount.note}
                                {canManageFinances && firstUnpriced ? (
                                    <InstructorRateDialog
                                        schoolSlug={schoolSlug}
                                        instructorUuid={
                                            firstUnpriced.instructorUuid
                                        }
                                        instructorName={
                                            firstUnpriced.instructorName
                                        }
                                        hourlyRate={null}
                                        triggerLabel="Ustaw stawkę"
                                    />
                                ) : (
                                    ' Stawki ustawia osoba zarządzająca finansami szkoły.'
                                )}
                            </p>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
};
