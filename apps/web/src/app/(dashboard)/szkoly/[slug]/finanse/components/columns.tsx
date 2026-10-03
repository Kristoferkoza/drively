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
        cell: (payment) => (
            <Badge variant={getPaymentStatusVariant(payment.status)}>
                {getPaymentStatusLabel(payment.status)}
            </Badge>
        ),
    }),
    createColumn<FinancePayment, number>({
        accessorKey: 'amount',
        header: 'Kwota brutto',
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
        cellClassName: 'font-bold tabular-nums',
    }),
    // Both exist only for a course paid through the platform.
    ...(isModuleEnabled('marketplace')
        ? [
              createColumn<FinancePayment, number>({
                  accessorKey: 'platformFeeAmount',
                  header: 'Prowizja',
                  cell: (_payment, platformFeeAmount) =>
                      platformFeeAmount > 0
                          ? formatMoney(platformFeeAmount)
                          : '-',
                  cellClassName: 'tabular-nums',
              }),
              createColumn<FinancePayment, number>({
                  accessorKey: 'providerFeeAmount',
                  header: 'Koszt płatności',
                  cell: (_payment, providerFeeAmount) =>
                      providerFeeAmount > 0
                          ? formatMoney(providerFeeAmount)
                          : '-',
                  cellClassName: 'tabular-nums',
              }),
          ]
        : []),
    createColumn<FinancePayment, number>({
        accessorKey: 'sellerAmount',
        header: 'Należne szkole',
        cell: (_payment, sellerAmount) =>
            sellerAmount > 0 ? formatMoney(sellerAmount) : '-',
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
            outstandingAmount > 0 ? formatMoney(outstandingAmount) : '-',
        cellClassName: 'tabular-nums',
    }),
];
