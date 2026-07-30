import { View } from 'react-native';

import { Badge, Card, Text } from '@/components/ui';
import { formatAmount } from '@/features/payments/presentation';
import { formatDate } from '@/lib/date';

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
                {payment ? (
                    <Badge variant={paymentStatus(payment.status).tone}>
                        {paymentStatus(payment.status).label}
                    </Badge>
                ) : null}
            </View>

            {payment ? (
                <View className="gap-2">
                    {withheld ? (
                        <Text className="text-sm text-muted-foreground">
                            Kwoty widzi osoba z dostępem do finansów szkoły.
                        </Text>
                    ) : (
                        <>
                            <Row
                                label="Kwota"
                                value={formatAmount(payment.amount ?? 0, 'PLN')}
                            />
                            {payment.refundedAmount ? (
                                <Row
                                    label="Zwrócone"
                                    value={formatAmount(
                                        payment.refundedAmount,
                                        'PLN',
                                    )}
                                />
                            ) : null}
                        </>
                    )}
                    {payment.paidAt ? (
                        <Row
                            label="Opłacone"
                            value={formatDate(payment.paidAt)}
                        />
                    ) : null}
                </View>
            ) : null}

            {balance ? (
                <View className="gap-2">
                    <Row
                        label="Godziny odbyte"
                        value={`${formatUnits(balance.completedUnits)} / ${formatUnits(
                            balance.requiredUnits,
                        )}`}
                    />
                    {balance.scheduledUnits > 0 ? (
                        <Row
                            label="Umówione"
                            value={formatUnits(balance.scheduledUnits)}
                        />
                    ) : null}
                    <Row
                        label="Do przejechania"
                        value={formatUnits(balance.remainingUnits)}
                    />
                    {/* The two remainders differ once something is booked, and the
                        difference is the whole point: what is left to arrange is
                        not what is left to drive. */}
                    {balance.remainingAfterScheduledUnits !==
                    balance.remainingUnits ? (
                        <Row
                            label="Do umówienia"
                            value={formatUnits(
                                balance.remainingAfterScheduledUnits,
                            )}
                        />
                    ) : null}
                </View>
            ) : null}
        </Card>
    );
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <View className="flex-row justify-between gap-3">
            <Text className="text-sm text-muted-foreground">{label}</Text>
            <Text className="flex-1 text-right text-sm">{value}</Text>
        </View>
    );
}
