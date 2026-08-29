import { useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import {
    Badge,
    Button,
    Card,
    Heading,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { fetchPayment } from '@/features/payments/api';
import {
    getCheckoutView,
    nextPollDelayMs,
} from '@/features/payments/checkoutState';
import { openCheckout } from '@/features/payments/openCheckout';
import { formatPaymentAmount } from '@/features/payments/presentation';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * Where a payment lands after the learner leaves for the provider.
 *
 * Reachable as a deep link (`drively://platnosc/<uuid>`) and from the payment
 * list. The screen never decides anything itself: it asks the server what the
 * session looks like now, because the return from the provider is not proof of
 * payment - only the webhook is.
 *
 * Two things bring it up to date: coming back to the foreground (which is what
 * returning from the browser looks like) and, while the answer is still
 * pending, a backing-off poll.
 */
export default function CheckoutHandoffScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const queryClient = useQueryClient();
    const [attempt, setAttempt] = useState(0);

    const payment = useQuery({
        queryKey: ['payment', uuid],
        queryFn: () => fetchPayment(uuid),
        enabled: Boolean(uuid),
    });
    useAuthErrorSignOut(payment.error);

    const view = payment.data ? getCheckoutView(payment.data) : null;
    const refetch = payment.refetch;
    const keepChecking = view?.keepChecking ?? false;

    // Returning from the browser is an app-state change, not a navigation, so
    // that is what has to trigger the re-read.
    const refetchRef = useRef(refetch);
    // Written in an effect, not during render. A ref is not part of the render
    // output, and React only guarantees the write happened once the commit is
    // done; assigning it in the body makes the value depend on renders that may
    // be thrown away. Both listeners below read it at event time, long after.
    useEffect(() => {
        refetchRef.current = refetch;
    }, [refetch]);

    useEffect(() => {
        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') void refetchRef.current();
        });
        return () => subscription.remove();
    }, []);

    useEffect(() => {
        if (!keepChecking) return;
        const timer = setTimeout(() => {
            setAttempt((current) => current + 1);
            void refetchRef.current();
        }, nextPollDelayMs(attempt));
        return () => clearTimeout(timer);
    }, [keepChecking, attempt]);

    // Once it is settled, the list and everything gated on access are stale.
    useEffect(() => {
        if (view && !view.keepChecking) {
            void queryClient.invalidateQueries({ queryKey: ['payments'] });
            void queryClient.invalidateQueries({
                queryKey: ['payment-subscriptions'],
            });
        }
    }, [view, queryClient]);

    return (
        <Screen scroll edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ title: 'Płatność' }} />

            <QueryState
                isLoading={payment.isLoading}
                isError={!!payment.error}
                onRetry={payment.refetch}
                errorText="Nie udało się sprawdzić stanu płatności."
            >
                {payment.data && view && (
                    <View className="gap-4">
                        <Card className="gap-2">
                            <Badge
                                variant={
                                    view.stage === 'success'
                                        ? 'success'
                                        : view.stage === 'failed'
                                          ? 'destructive'
                                          : view.stage === 'action-required'
                                            ? 'warning'
                                            : 'pending'
                                }
                            >
                                {view.title}
                            </Badge>
                            <Heading className="text-title">
                                {payment.data.productName}
                            </Heading>
                            <Text weight="bold">
                                {formatPaymentAmount(
                                    payment.data,
                                    payment.data.amount,
                                )}
                            </Text>
                            <Text className="text-dense text-muted-foreground">
                                {view.description}
                            </Text>
                        </Card>

                        {view.canReopen && payment.data.checkoutUrl && (
                            <Button
                                onPress={() => {
                                    // The sheet stays attached to the app, so
                                    // closing it lands back here and the answer
                                    // is re-read at once - never inferred from
                                    // the fact that it closed.
                                    void openCheckout(
                                        payment.data.checkoutUrl,
                                    ).finally(() => void payment.refetch());
                                }}
                            >
                                {view.stage === 'action-required'
                                    ? 'Dokończ płatność'
                                    : 'Otwórz stronę płatności'}
                            </Button>
                        )}

                        <Button
                            variant="outline"
                            onPress={() => router.replace('/profil/platnosci')}
                        >
                            Wróć do płatności
                        </Button>
                    </View>
                )}
            </QueryState>
        </Screen>
    );
}
