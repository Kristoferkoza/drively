import { StaticTable, createColumn } from '@/components/static-table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { BRAND_NAME } from '@/lib/brand';
import { formatDateTime } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';

import type { FinanceSettlementTransaction } from '../../lib/schemas';

interface SettlementTransactionsListProps {
    transactions: FinanceSettlementTransaction[];
    transactionsTotalCount: number;
}

type MoneyAmount = Parameters<typeof formatMoney>[0];

// Money columns are right-aligned with tabular figures, so amounts line up in a
// column and can be compared by scanning instead of reading.
const amountColumn = (
    header: string,
    pick: (transaction: FinanceSettlementTransaction) => MoneyAmount,
    emphasised = false,
) =>
    createColumn<FinanceSettlementTransaction>({
        header,
        cell: (transaction) =>
            formatMoney(pick(transaction), {
                currency: transaction.currency,
            }),
        headerClassName: 'text-right',
        cellClassName: emphasised
            ? 'text-right font-bold tabular-nums'
            : 'text-right tabular-nums',
    });

const transactionColumns = [
    createColumn<FinanceSettlementTransaction>({
        header: 'Źródło',
        role: 'title',
        cell: (transaction) => (
            <>
                <p className="font-bold">
                    {transaction.sourceLabel || transaction.productName}
                </p>
                <p className="text-muted-foreground text-xs">
                    {transaction.providerReference}
                </p>
            </>
        ),
    }),
    createColumn<FinanceSettlementTransaction>({
        header: 'Data',
        cell: (transaction) => formatDateTime(transaction.completedAt),
        cellClassName: 'tabular-nums',
    }),
    amountColumn('Brutto', (transaction) => transaction.amount),
    amountColumn('Prowizja', (transaction) => transaction.platformFeeAmount),
    amountColumn(
        'Koszt obsługi płatności',
        (transaction) => transaction.providerFeeAmount,
    ),
    amountColumn(
        `Po prowizji ${BRAND_NAME}`,
        (transaction) => transaction.sellerAmount,
    ),
    amountColumn(
        'Po kosztach obsługi płatności',
        (transaction) => transaction.providerNetAmount,
        true,
    ),
];

export const SettlementTransactionsList = ({
    transactions,
    transactionsTotalCount,
}: SettlementTransactionsListProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Transakcje rozliczeniowe</CardTitle>
        </CardHeader>
        <CardContent>
            <StaticTable
                data={transactions}
                columns={transactionColumns}
                caption="Transakcje rozliczeniowe szkoły"
                getRowKey={(transaction) => transaction.uuid}
                emptyMessage="Brak zakończonych transakcji przypisanych do tej szkoły."
            />
            {transactionsTotalCount > transactions.length && (
                <p className="text-muted-foreground mt-3 text-sm">
                    Pokazano {transactions.length} z {transactionsTotalCount}{' '}
                    transakcji.
                </p>
            )}
        </CardContent>
    </Card>
);
