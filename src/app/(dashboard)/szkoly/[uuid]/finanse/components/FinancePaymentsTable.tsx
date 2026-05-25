import { ReceiptText } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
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

export const FinancePaymentsTable = ({ payments }: FinancePaymentsTableProps) => {
    if (payments.length === 0) {
        return (
            <Card>
                <CardContent className="flex flex-col items-center justify-center gap-4 py-12 text-center">
                    <div className="bg-muted text-muted-foreground flex size-14 items-center justify-center rounded-full">
                        <ReceiptText className="size-7" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                        <h2 className="text-lg font-semibold">Brak płatności</h2>
                        <p className="text-muted-foreground max-w-lg text-sm">
                            Nie znaleziono płatności dla wybranych filtrów.
                        </p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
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
                                <div className="font-medium">{payment.studentName}</div>
                                <div className="text-muted-foreground text-xs">
                                    {payment.studentEmail}
                                </div>
                            </div>
                        </TableCell>
                        <TableCell>
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="default" showIcon={false}>
                                    {payment.category}
                                </Badge>
                                <span>{payment.courseLabel}</span>
                            </div>
                        </TableCell>
                        <TableCell>
                            <FinanceStatusBadge status={payment.status} />
                        </TableCell>
                        <TableCell className="font-medium tabular-nums">
                            {formatPriceWithCurrency(payment.amount)}
                        </TableCell>
                        <TableCell>{formatDate(payment.paidAt)}</TableCell>
                        <TableCell className="tabular-nums">
                            {payment.outstandingAmount > 0
                                ? formatPriceWithCurrency(payment.outstandingAmount)
                                : '—'}
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
};
