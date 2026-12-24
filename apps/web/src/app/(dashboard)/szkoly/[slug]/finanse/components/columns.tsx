import { createColumn } from '@/components/static-table';
import { Badge } from '@/components/ui/badge';

import { isModuleEnabled } from '@/lib/feature-flags';
import { formatDate } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import {
    getPaymentStatusLabel,
    getPaymentStatusVariant,
} from '@/lib/status/payments';

import type { FinancePayment } from '../lib/schemas';

export const financePaymentColumns = [
    createColumn<FinancePayment>({
        header: 'Kursant',
        cell: (payment) => (
            <div className="space-y-1">
                <div className="font-bold">
                    {payment.studentName || 'Dane kursanta ukryte'}
                </div>
                {payment.studentEmail && (
                    <div className="text-muted-foreground text-xs">
                        {payment.studentEmail}
                    </div>
                )}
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
        cell: (payment) => (
            <Badge variant={getPaymentStatusVariant(payment.status)}>
                {getPaymentStatusLabel(payment.status)}
            </Badge>
        ),
    }),
    createColumn<FinancePayment, number>({
        accessorKey: 'amount',
        header: 'Kwota brutto',
        sortKey: 'amount',
        headerClassName: 'text-right',
        cell: (payment, amount) => (
            <div className="space-y-0.5">
                <div>{formatMoney(amount)}</div>
                {payment.refundedAmount > 0 && (
                    <div className="text-muted-foreground text-xs font-normal">
                        zwrot {formatMoney(payment.refundedAmount)}
                    </div>
                )}
                {/* the school does not decide a Drively promotion
                    code, so at minimum it sees that one applied here and how
                    large the discount was. */}
                {payment.promotionCode && (
                    <div className="text-muted-foreground text-xs font-normal">
                        kod {payment.promotionCode} (-
                        {formatMoney(payment.promotionDiscountAmount)})
                    </div>
                )}
            </div>
        ),
        cellClassName: 'text-right font-bold tabular-nums',
    }),
    // Both exist only for a course paid through the platform.
    ...(isModuleEnabled('marketplace')
        ? [
              createColumn<FinancePayment, number>({
                  accessorKey: 'platformFeeAmount',
                  header: 'Prowizja',
                  headerClassName: 'text-right',
                  cell: (_payment, platformFeeAmount) =>
                      platformFeeAmount > 0
                          ? formatMoney(platformFeeAmount)
                          : '-',
                  cellClassName: 'text-right tabular-nums',
              }),
              createColumn<FinancePayment, number>({
                  accessorKey: 'providerFeeAmount',
                  header: 'Koszt obsługi płatności',
                  headerClassName: 'text-right',
                  cell: (_payment, providerFeeAmount) =>
                      providerFeeAmount > 0
                          ? formatMoney(providerFeeAmount)
                          : '-',
                  cellClassName: 'text-right tabular-nums',
              }),
          ]
        : []),
    createColumn<FinancePayment, number>({
        accessorKey: 'sellerAmount',
        header: 'Należne szkole',
        sortKey: 'seller',
        headerClassName: 'text-right',
        cell: (_payment, sellerAmount) =>
            sellerAmount > 0 ? formatMoney(sellerAmount) : '-',
        cellClassName: 'text-right font-bold tabular-nums',
    }),
    createColumn<FinancePayment, Date | null>({
        accessorKey: 'paidAt',
        header: 'Data',
        sortKey: 'paid-at',
        cell: (_payment, paidAt) => formatDate(paidAt),
    }),
    createColumn<FinancePayment, number>({
        accessorKey: 'outstandingAmount',
        header: 'Zaległość',
        sortKey: 'outstanding',
        headerClassName: 'text-right',
        cell: (_payment, outstandingAmount) =>
            outstandingAmount > 0 ? formatMoney(outstandingAmount) : '-',
        cellClassName: 'text-right tabular-nums',
    }),
];
