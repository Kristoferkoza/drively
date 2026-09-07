import { CreditCard } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { BRAND_NAME } from '@/lib/brand';
import { formatDate } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import {
    getCoursePaymentStatusLabel,
    type PaymentStatus,
} from '@/lib/status/payments';

import type { MyCourse } from '../lib/schemas';
import { CourseInfoStat } from './CourseInfoStat';

interface CoursePaymentCardProps {
    payment: MyCourse['payment'];
    installments: MyCourse['installments'];
    paymentStatus: PaymentStatus;
}

/**
 * What this course costs and what the school has recorded as received.
 *
 * PANEL-02. Two sources answer that, and they can both be there at once.
 * `payment` is a Drively checkout transaction, null for everybody the school
 * entered itself. `installments` is what the office agreed and ticked off as it
 * arrived, in cash or by transfer, and it can be added to a course that was
 * bought through the checkout. Before this the card knew only the first, so a
 * learner who had paid the school in cash read "Brak płatności" while the panel
 * showed the same course part paid.
 */
export const CoursePaymentCard = ({
    payment,
    installments,
    paymentStatus,
}: CoursePaymentCardProps) => {
    const hasSchedule = installments.installments.length > 0;

    return (
        <Card>
            <CardHeader>
                <IconText icon={CreditCard} iconTone="primary">
                    <CardTitle>Płatność</CardTitle>
                </IconText>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
                {/* Both sources when both exist, not one instead of the other.
                    A learner can have paid through the checkout and then have
                    the school record a follow-up instalment in cash on the same
                    course; hiding the transaction would take away the status
                    and any refund they already had. */}
                {(!hasSchedule || payment) && (
                    <>
                        <CourseInfoStat
                            icon={CreditCard}
                            label="Status"
                            value={getCoursePaymentStatusLabel(paymentStatus)}
                        />
                        <CourseInfoStat
                            icon={CreditCard}
                            label={
                                hasSchedule
                                    ? `Zapłacono w ${BRAND_NAME}`
                                    : 'Kwota'
                            }
                            value={payment ? formatMoney(payment.amount) : '-'}
                        />
                        {payment && payment.refundedAmount > 0 && (
                            <CourseInfoStat
                                icon={CreditCard}
                                label="Zwrócono"
                                value={formatMoney(payment.refundedAmount)}
                            />
                        )}
                    </>
                )}

                {hasSchedule && (
                    <>
                        <CourseInfoStat
                            icon={CreditCard}
                            label="Uzgodniono"
                            value={formatMoney(installments.totalAmount)}
                        />
                        <CourseInfoStat
                            icon={CreditCard}
                            label="Wpłacono"
                            value={formatMoney(installments.paidAmount)}
                        />
                        <CourseInfoStat
                            icon={CreditCard}
                            label="Pozostało"
                            value={formatMoney(installments.outstandingAmount)}
                        />

                        <ul className="space-y-1 border-t pt-3">
                            {installments.installments.map((installment) => (
                                <li
                                    key={installment.uuid}
                                    className="flex items-center justify-between gap-3"
                                >
                                    <span className="text-muted-foreground">
                                        {formatDate(installment.dueOn)}
                                    </span>
                                    <span className="tabular-nums">
                                        {formatMoney(installment.amount)}
                                    </span>
                                    <span
                                        className={
                                            installment.isOverdue
                                                ? 'text-destructive'
                                                : 'text-muted-foreground'
                                        }
                                    >
                                        {installment.isPaid
                                            ? 'wpłacono'
                                            : installment.isOverdue
                                              ? 'po terminie'
                                              : 'do zapłaty'}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </CardContent>
        </Card>
    );
};
