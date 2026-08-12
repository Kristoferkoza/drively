import { useState } from 'react';
import { View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Receipt } from 'lucide-react-native';

import { EmptyState, Heading, QueryState, Screen, Text } from '@/components/ui';
import { PaymentCard } from '@/features/payments/PaymentCard';
import { SubscriptionCard } from '@/features/payments/SubscriptionCard';
import { fetchPayments, fetchSubscriptions } from '@/features/payments/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * Everything the learner has paid for, and everything still charging them.
 *
 * Subscriptions come first even though there are usually fewer of them: a
 * recurring charge is the only thing on this screen that will take money again,
 * so burying it under a history of settled ones puts the actionable item last.
 */
export default function PaymentsScreen() {
    const [error, setError] = useState<string | null>(null);

    const payments = useQuery({
        queryKey: ['payments'],
        queryFn: fetchPayments,
    });
    const subscriptions = useQuery({
        queryKey: ['payment-subscriptions'],
        queryFn: fetchSubscriptions,
    });
    useAuthErrorSignOut(payments.error ?? subscriptions.error);

    return (
        <Screen scroll edges={['bottom']} className="gap-6 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Płatności' }} />

            {error ? (
                <Text
                    className="text-sm text-destructive"
                    accessibilityRole="alert"
                >
                    {error}
                </Text>
            ) : null}

            {/* A failed load must not vanish: a recurring charge is the one
                thing here that takes money again, so a silent empty would hide
                exactly what the learner needs to see and cancel. */}
            <QueryState
                isLoading={subscriptions.isLoading}
                isError={!!subscriptions.error}
                onRetry={subscriptions.refetch}
                errorText="Nie udało się wczytać subskrypcji."
            >
                {subscriptions.data && subscriptions.data.length > 0 ? (
                    <View className="gap-3">
                        <Heading className="text-lg">Subskrypcje</Heading>
                        {subscriptions.data.map((subscription) => (
                            <SubscriptionCard
                                key={subscription.uuid}
                                subscription={subscription}
                                onError={setError}
                            />
                        ))}
                    </View>
                ) : null}
            </QueryState>

            <View className="gap-3">
                <Heading className="text-lg">Historia płatności</Heading>

                <QueryState
                    isLoading={payments.isLoading}
                    isError={!!payments.error}
                    onRetry={payments.refetch}
                    errorText="Nie udało się wczytać płatności."
                >
                    {payments.data && payments.data.length > 0 ? (
                        <View className="gap-3">
                            {payments.data.map((payment) => (
                                <PaymentCard
                                    key={payment.uuid}
                                    payment={payment}
                                    onComplain={(item) =>
                                        router.push(
                                            `/profil/reklamacja/${item.uuid}`,
                                        )
                                    }
                                />
                            ))}
                        </View>
                    ) : (
                        <EmptyState
                            icon={Receipt}
                            title="Brak płatności"
                            description="Nie masz jeszcze żadnej płatności w Drively. Pojawią się tu razem z dokumentami sprzedaży."
                        />
                    )}
                </QueryState>
            </View>
        </Screen>
    );
}
