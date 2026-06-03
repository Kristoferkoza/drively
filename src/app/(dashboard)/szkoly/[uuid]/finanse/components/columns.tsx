import { createColumn } from '@/components/static-table';
import { Badge } from '@/components/ui/badge';

import { formatPriceWithCurrency } from '@/utils/price';

import type { FinancePayment } from '../lib/schemas';
import { FinanceStatusBadge } from './FinanceStatusBadge';

const formatDate = (value: Date | null) => {
    if (!value) return '—';
    return new Intl.DateTimeFormat('pl-PL').format(value);
};

export const financePaymentColumns = [
    createColumn<FinancePayment>({
        header: 'Kursant',
        cell: (payment) => (
            <div className="space-y-1">
                <div className="font-bold">{payment.studentName}</div>
                <div className="text-muted-foreground text-xs">
                    {payment.studentEmail}
                </div>
            </div>
        ),
    }),
    createColumn<FinancePayment>({
        header: 'Kurs',
        cell: (payment) => (
            <div className="flex flex-wrap items-center gap-2">
                <Badge showIcon={false}>{payment.category}</Badge>
                <span>{payment.courseLabel}</span>
            </div>
        ),
    }),
    createColumn<FinancePayment>({
        header: 'Status',
        cell: (payment) => <FinanceStatusBadge status={payment.status} />,
    }),
    createColumn<FinancePayment, number>({
        accessorKey: 'amount',
        header: 'Kwota',
        cell: (_payment, amount) => formatPriceWithCurrency(amount),
        cellClassName: 'font-bold tabular-nums',
    }),
    createColumn<FinancePayment, Date | null>({
        accessorKey: 'paidAt',
        header: 'Data',
        cell: (_payment, paidAt) => formatDate(paidAt),
    }),
    createColumn<FinancePayment, number>({
        accessorKey: 'outstandingAmount',
        header: 'Zaległość',
        cell: (_payment, outstandingAmount) =>
            outstandingAmount > 0
                ? formatPriceWithCurrency(outstandingAmount)
                : '—',
        cellClassName: 'tabular-nums',
    }),
];
