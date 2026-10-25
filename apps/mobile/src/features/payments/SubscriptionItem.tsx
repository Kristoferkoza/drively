import { useState } from 'react';
import { Alert, type TextStyle } from 'react-native';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Badge, Button, Card, FormError, Heading, Text } from '@/components/ui';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { formatDate } from '@/lib/date';
import { keys } from '@/lib/query/keys';

import { cancelSubscription, type PaymentSubscription } from './api';
import {
    formatAmount,
    getBillingPeriodLabel,
    getSubscriptionDetail,
    getSubscriptionStatus,
} from './presentation';

// Amounts and dates are scanned down a column rather than read (DESIGN.md §5
// point 4). React Native takes this as a style, never as a class.
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

// The server's answer: only a subscription that will renew can be cancelled.
export function isRenewing(subscription: PaymentSubscription): boolean {
    return subscription.canCancel;
}

// Cancelling ends the subscription at the end of the paid period rather than on
// the spot, so the confirmation names the date access actually runs to. Wrong
// in either direction is a support ticket.
export function SubscriptionItem({
    subscription,
    marker,
}: {
    subscription: PaymentSubscription;
    marker: boolean;
}) {
    const queryClient = useQueryClient();
    // The failure belongs beside the button that caused it. A screen-level
    // message could sit several viewports above the thumb that pressed
    // "Anuluj subskrypcję", which is where the reader is looking.
    const [error, setError] = useState<string | null>(null);

    const cancel = useMutation({
        mutationFn: () => cancelSubscription(subscription.uuid),
        onSuccess: () => {
            setError(null);
            void queryClient.invalidateQueries({
                queryKey: keys.payments.subscriptions,
            });
        },
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się anulować subskrypcji. Spróbuj ponownie.',
                }),
            ),
    });

    const endsOn = formatDate(subscription.currentPeriodEnd);
    const renewing = isRenewing(subscription);
    const active = subscription.status === 'ACTIVE';
    const status = getSubscriptionStatus(subscription.status);
    const price = `${formatAmount(
        subscription.amount,
        subscription.currency,
    )} ${getBillingPeriodLabel(subscription.billingPeriod)}`;

    return (
        <Card
            weight={
                marker
                    ? 'hero'
                    : active || subscription.status === 'PAST_DUE'
                      ? 'plain'
                      : 'quiet'
            }
            marker={marker}
            className="gap-2"
        >
            <Text weight="bold">{subscription.productName}</Text>

            {renewing ? (
                <>
                    <Heading className="text-title" style={TABULAR}>
                        {price}
                    </Heading>
                    <Text className="text-dense text-muted-foreground">
                        {`Kolejne odnowienie ${endsOn}.`}
                    </Text>
                    <Button
                        variant="outline"
                        size="sm"
                        className="mt-1 self-start"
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
                    {error && <FormError>{error}</FormError>}
                </>
            ) : (
                <>
                    <Text
                        className="text-dense text-muted-foreground"
                        style={TABULAR}
                    >
                        {price}
                    </Text>
                    {active ? (
                        // Cancelled, but the period already paid for runs on.
                        <>
                            <Badge variant="default">Anulowana</Badge>
                            <Text className="text-dense text-muted-foreground">
                                {`Dostęp masz jeszcze do ${endsOn}.`}
                            </Text>
                        </>
                    ) : (
                        // Cancelled, expired or unpaid: none of these renews, so
                        // there is nothing left to cancel and the badge with this
                        // line is the whole story.
                        <>
                            <Badge variant={status.variant}>
                                {status.label}
                            </Badge>
                            <Text className="text-dense text-muted-foreground">
                                {getSubscriptionDetail(subscription)}
                            </Text>
                        </>
                    )}
                </>
            )}
        </Card>
    );
}
