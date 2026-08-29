import { View } from 'react-native';

import { Badge, Card, DetailRow, Text } from '@/components/ui';
import { formatDate } from '@/lib/date';
import { formatPlnAmount } from '@/lib/money';

import { type StudentDetail } from './api';
import { formatUnits, isMoneyWithheld, paymentStatus } from './formalities';

/**
 * What the learner owes and how many hours they have left.
 *
 * Two questions that arrive together at the kerb ("czy mam z nim jeszcze
 * jeździć") but are classified differently: the hours are operational, the
 * amounts are financial. A reader without the finance capability gets the status
 * and the balance with the amounts withheld (ABAC-03), and the card says the
 * amounts are withheld rather than printing a blank that reads as broken.
 */
export function MoneyCard({ student }: { student: StudentDetail }) {
    const payment = student.payment;
    const withheld = isMoneyWithheld(payment);
    const balance = student.practiceBalance;

    return (
        <Card className="gap-3">
            <View className="flex-row items-center justify-between gap-3">
                <Text weight="bold">Płatność i saldo</Text>
                {payment && (
                    <Badge variant={paymentStatus(payment.status).tone}>
                        {paymentStatus(payment.status).label}
                    </Badge>
                )}
            </View>

            {payment && (
                <View className="gap-2">
                    {withheld ? (
                        <Text className="text-dense text-muted-foreground">
                            Kwoty widzi osoba z dostępem do finansów szkoły.
                        </Text>
                    ) : (
                        <>
                            {/* This roster row is always a course payment
                                (`CoursePayment`, mirrored from
                                `CheckoutSession.amount` for a
                                `course_enrollment` session): whole zloty, not
                                the minor units the payments module uses
                                elsewhere, so it uses `formatPlnAmount`
                                directly instead of `formatAmount`
                                (QA-MOBILE-024). */}
                            <DetailRow
                                label="Kwota"
                                value={formatPlnAmount(
                                    payment.amount ?? 0,
                                    'PLN',
                                )}
                            />
                            {payment.refundedAmount ? (
                                <DetailRow
                                    label="Zwrócone"
                                    value={formatPlnAmount(
                                        payment.refundedAmount,
                                        'PLN',
                                    )}
                                />
                            ) : null}
                        </>
                    )}
                    {payment.paidAt && (
                        <DetailRow
                            label="Opłacone"
                            value={formatDate(payment.paidAt)}
                        />
                    )}
                </View>
            )}

            {balance && (
                <View className="gap-2">
                    <DetailRow
                        label="Godziny odbyte"
                        value={`${formatUnits(balance.completedUnits)} / ${formatUnits(
                            balance.requiredUnits,
                        )}`}
                    />
                    {balance.scheduledUnits > 0 && (
                        <DetailRow
                            label="Umówione"
                            value={formatUnits(balance.scheduledUnits)}
                        />
                    )}
                    <DetailRow
                        label="Do przejechania"
                        value={formatUnits(balance.remainingUnits)}
                    />
                    {/* The two remainders differ once something is booked, and the
                        difference is the whole point: what is left to arrange is
                        not what is left to drive. */}
                    {balance.remainingAfterScheduledUnits !==
                        balance.remainingUnits && (
                        <DetailRow
                            label="Do umówienia"
                            value={formatUnits(
                                balance.remainingAfterScheduledUnits,
                            )}
                        />
                    )}
                </View>
            )}
        </Card>
    );
}
