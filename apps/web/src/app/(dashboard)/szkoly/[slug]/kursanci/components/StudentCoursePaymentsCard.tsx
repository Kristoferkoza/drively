import { ReceiptText } from 'lucide-react';

import {
    DetailSectionCard,
    DetailSectionTitle,
} from '@/components/DetailSectionCard';
import { EmptyState } from '@/components/EmptyState';
import { RecordRow } from '@/components/RecordRow';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';

import { formatMoney } from '@/lib/formatters/money';
import {
    getPaymentStatusLabel,
    getPaymentStatusVariant,
} from '@/lib/status/payments';

import type { SchoolStudentDetail } from '../lib/schemas';

/** Where a payment risk on the risks card lands. */
export const STUDENT_COURSE_PAYMENTS_ANCHOR = 'zaplata-za-kurs';

interface StudentCoursePaymentsCardProps {
    payments: SchoolStudentDetail['payments'];
}

export const StudentCoursePaymentsCard = ({
    payments,
}: StudentCoursePaymentsCardProps) => (
    <DetailSectionCard
        id={STUDENT_COURSE_PAYMENTS_ANCHOR}
        header={<DetailSectionTitle>Zapłata za kurs</DetailSectionTitle>}
    >
        {payments === null ? (
            <EmptyState
                icon={ReceiptText}
                title="Tylko dla finansów"
                description="Płatności online widzi osoba z dostępem do finansów szkoły."
                variant="inline"
            />
        ) : payments.length > 0 ? (
            <div className="space-y-2">
                {payments.map((payment) => (
                    <RecordRow key={payment.uuid}>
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
                        {/* One checkout's own status; the course's settlement is on the card header. */}
                        <Badge
                            variant={getPaymentStatusVariant(payment.status)}
                        >
                            {getPaymentStatusLabel(payment.status)}
                        </Badge>
                    </RecordRow>
                ))}
            </div>
        ) : (
            <EmptyState
                icon={ReceiptText}
                title="Brak płatności online"
                description="Za ten kurs nie wpłynęła jeszcze żadna płatność online."
                variant="inline"
            />
        )}
    </DetailSectionCard>
);
