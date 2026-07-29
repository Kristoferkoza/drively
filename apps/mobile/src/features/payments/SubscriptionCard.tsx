import { Alert, View } from 'react-native';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Badge, Button, Card, Text } from '@/components/ui';
import { formatDate } from '@/lib/date';

import { cancelSubscription, type PaymentSubscription } from './api';
import { formatAmount } from './presentation';

const PERIOD_LABEL: Record<string, string> = {
    MONTHLY: 'miesięcznie',
    QUARTERLY: 'kwartalnie',
    YEARLY: 'rocznie',
};

/**
 * A recurring charge, with the one thing the learner comes here for: stopping it.
 *
 * Cancelling ends the subscription at the period they already paid for, not on
 * the spot - so the confirmation says which date access actually runs to.
 * Getting that wrong in either direction is a support ticket: "you took my
 * money" or "you cut me off early".
 */
export function SubscriptionCard({
    subscription,
    onError,
}: {
    subscription: PaymentSubscription;
    onError: (message: string) => void;
}) {
    const queryClient = useQueryClient();

    const cancel = useMutation({
        mutationFn: () => cancelSubscription(subscription.uuid),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: ['payment-subscriptions'],
            });
        },
        onError: () =>
            onError('Nie udało się anulować subskrypcji. Spróbuj ponownie.'),
    });

    const endsOn = formatDate(subscription.currentPeriodEnd);

    return (
        <Card className="gap-2">
            <View className="flex-row items-start justify-between gap-3">
                <Text weight="bold" className="flex-1">
                    {subscription.productName}
                </Text>
                <Text weight="bold">
                    {formatAmount(subscription.amount, subscription.currency)}
                </Text>
            </View>

            <Text className="text-sm text-muted-foreground">
                {`Odnawia się ${
                    PERIOD_LABEL[subscription.billingPeriod] ??
                    subscription.billingPeriod
                }`}
            </Text>

            {subscription.cancelAtPeriodEnd ? (
                <>
                    <Badge variant="secondary">Anulowana</Badge>
                    <Text className="text-sm text-muted-foreground">
                        {`Dostęp masz jeszcze do ${endsOn}.`}
                    </Text>
                </>
            ) : (
                <>
                    <Text className="text-sm text-muted-foreground">
                        {`Kolejne odnowienie ${endsOn}.`}
                    </Text>
                    <Button
                        variant="outline"
                        size="sm"
                        loading={cancel.isPending}
                        onPress={() =>
                            Alert.alert(
                                'Anulować subskrypcję?',
                                `Nie zostanie odnowiona, ale dostęp masz do końca opłaconego okresu, czyli do ${endsOn}.`,
                                [
                                    { text: 'Wróć', style: 'cancel' },
                                    {
                                        text: 'Anuluję',
                                        style: 'destructive',
                                        onPress: () => cancel.mutate(),
                                    },
                                ],
                            )
                        }
                    >
                        Anuluj subskrypcję
                    </Button>
                </>
            )}
        </Card>
    );
}
