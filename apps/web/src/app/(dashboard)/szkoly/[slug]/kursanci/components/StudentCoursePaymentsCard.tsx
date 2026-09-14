import { ReceiptText } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Heading } from '@/components/Heading';
import { DateTime } from '@/components/time/DateTime';

import { formatMoney } from '@/lib/formatters/money';

import type { SchoolStudentDetail } from '../lib/schemas';
import { PaymentStatusBadge } from './PaymentStatusBadge';

interface StudentCoursePaymentsCardProps {
    payments: SchoolStudentDetail['payments'];
}

export const StudentCoursePaymentsCard = ({
    payments,
}: StudentCoursePaymentsCardProps) => (
    <div className="bg-card space-y-3 rounded-lg border p-4">
        <Heading level={2} size="sm">
            Płatności
        </Heading>
        {payments.length > 0 ? (
            <div className="space-y-2">
                {payments.map((payment) => (
                    <div
                        key={payment.uuid}
                        className="bg-muted flex items-center justify-between rounded-none p-3 text-sm"
                    >
                        <div>
                            <div className="font-bold tabular-nums">
                                {formatMoney(payment.amount)}
                            </div>
                            <div className="text-muted-foreground text-xs">
                                {payment.paidAt ? (
                                    <DateTime
                                        date={payment.paidAt}
                                        format="datetime"
                                    />
                                ) : (
                                    'Brak daty płatności'
                                )}
                            </div>
                            {payment.refundedAmount > 0 && (
                                <div className="text-muted-foreground text-xs tabular-nums">
                                    Zwrócono{' '}
                                    {formatMoney(payment.refundedAmount)}
                                    {payment.refundedAt && (
                                        <>
                                            {' · '}
                                            <DateTime
                                                date={payment.refundedAt}
                                                format="date"
                                            />
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                        <PaymentStatusBadge status={payment.status} />
                    </div>
                ))}
            </div>
        ) : (
            <EmptyState
                icon={ReceiptText}
                title="Brak płatności"
                description="Dla tego kursu nie zaksięgowano jeszcze płatności."
                variant="inline"
            />
        )}
    </div>
);
