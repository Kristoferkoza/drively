import { ReceiptText } from 'lucide-react';

import { EntityListEmptyState, EntityTable } from '@/components/entity';
import { Badge } from '@/components/ui/badge';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

import { formatPriceWithCurrency } from '@/utils/price';

import type { FinancePayment } from '../lib/schemas';
import { FinanceStatusBadge } from './FinanceStatusBadge';

const formatDate = (value: Date | null) => {
    if (!value) return '—';
    return new Intl.DateTimeFormat('pl-PL').format(value);
};

interface FinancePaymentsTableProps {
    payments: FinancePayment[];
}

export const FinancePaymentsTable = ({
    payments,
}: FinancePaymentsTableProps) => {
    if (payments.length === 0) {
        return (
            <EntityListEmptyState
                icon={ReceiptText}
                title="Brak płatności"
                description="Nie znaleziono płatności dla wybranych filtrów."
            />
        );
    }

    return (
        <EntityTable>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Kursant</TableHead>
                        <TableHead>Kurs</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Kwota</TableHead>
                        <TableHead>Data</TableHead>
                        <TableHead>Zaległość</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {payments.map((payment) => (
                        <TableRow key={payment.uuid}>
                            <TableCell>
                                <div className="space-y-1">
                                    <div className="font-bold">
                                        {payment.studentName}
                                    </div>
                                    <div className="text-muted-foreground text-xs">
                                        {payment.studentEmail}
                                    </div>
                                </div>
                            </TableCell>
                            <TableCell>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Badge showIcon={false}>
                                        {payment.category}
                                    </Badge>
                                    <span>{payment.courseLabel}</span>
                                </div>
                            </TableCell>
                            <TableCell>
                                <FinanceStatusBadge status={payment.status} />
                            </TableCell>
                            <TableCell className="font-bold tabular-nums">
                                {formatPriceWithCurrency(payment.amount)}
                            </TableCell>
                            <TableCell>{formatDate(payment.paidAt)}</TableCell>
                            <TableCell className="tabular-nums">
                                {payment.outstandingAmount > 0
                                    ? formatPriceWithCurrency(
                                          payment.outstandingAmount,
                                      )
                                    : '—'}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </EntityTable>
    );
};
