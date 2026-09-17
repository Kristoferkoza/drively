import { useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import {
    Badge,
    Button,
    Card,
    Group,
    Heading,
    QueryState,
    Row,
    Screen,
    ScreenHeader,
    Skeleton,
    Text,
} from '@/components/ui';
import { fetchPayment, type Payment } from '@/features/payments/api';
import {
    getCheckoutView,
    nextPollDelayMs,
    type CheckoutView,
} from '@/features/payments/checkoutState';
import { openCheckout } from '@/features/payments/openCheckout';
import {
    formatPaymentAmount,
    getPaymentDetail,
    getPaymentStatus,
} from '@/features/payments/presentation';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/date';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { profileRoutes } from '@/lib/routes';

/** An empty value is a label pointing at nothing, which on a money screen reads as a fact lost. */
function paymentFacts(payment: Payment): { label: string; value: string }[] {
    return [
        { label: 'Za co', value: payment.sourceLabel },
        { label: 'Rozpoczęto', value: formatDateTime(payment.createdAt) },
        {
            label: 'Zapłacono',
            value: payment.completedAt
                ? formatDateTime(payment.completedAt)
                : '',
        },
    ].filter((fact) => fact.value !== '');
}

// The tone-to-glyph map lives in the payment module and only there, or a private
// copy would render yesterday's glyph the day the shared one changes. The refund
// is named in words, because the badge still reports the session as paid.
function Outcome({ payment, view }: { payment: Payment; view: CheckoutView }) {
    const status = getPaymentStatus(payment.status);

    return (
        <Card weight="hero" marker className="gap-2">
            <Badge variant={status.variant}>{status.label}</Badge>
            <Heading className="text-title">{view.title}</Heading>
            <Text className="text-dense text-muted-foreground">
                {view.description}
            </Text>
            {payment.refundedAmount > 0 && (
                <Text className="text-dense">{getPaymentDetail(payment)}</Text>
            )}
        </Card>
    );
}

/** The return from the provider is not proof of payment, only the webhook is, so this asks the server. */
export default function CheckoutHandoffScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const queryClient = useQueryClient();
    const [attempt, setAttempt] = useState(0);

    const payment = useQuery({
        queryKey: keys.payments.detail(uuid),
        queryFn: () => fetchPayment(uuid),
        enabled: Boolean(uuid),
    });
    useAuthErrorSignOut(payment.error);

    const data = payment.data;
    const view = data ? getCheckoutView(data) : null;
    const refetch = payment.refetch;
    const keepChecking = view?.keepChecking ?? false;

    // Returning from the browser is an app-state change, not a navigation, so
    // that is what has to trigger the re-read.
    const refetchRef = useRef(refetch);
    // Written in an effect, not during render: React only guarantees a ref write
    // once the commit is done, so assigning in the body makes the value depend on
    // renders that may be thrown away.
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
            void queryClient.invalidateQueries({ queryKey: keys.payments.all });
            void queryClient.invalidateQueries({
                queryKey: keys.payments.subscriptions,
            });
        }
    }, [view, queryClient]);

    // The provider's page is worth reopening only when the session can still go
    // somewhere and there is an address to send the learner to.
    const canReopen = Boolean(view?.canReopen && data?.checkoutUrl);
    const facts = data ? paymentFacts(data) : [];

    return (
        <Screen
            scroll
            edges={['bottom']}
            className="pb-8"
            // The gesture people try first when they are waiting on money, on
            // the one screen whose entire job is to ask the server again.
            onRefresh={() => payment.refetch()}
        >
            <Stack.Screen options={{ title: 'Płatność' }} />

            {/* No plate: a payment has no short fact to carry on one, and an
                initial taken from the product name would be decoration, which
                the owner has already rejected. The amount takes that slot
                instead, because it is the number this screen is about. */}
            <ScreenHeader
                eyebrow="Status płatności"
                title={data?.productName ?? 'Płatność'}
                stats={
                    data
                        ? [
                              {
                                  label: 'Kwota',
                                  value: formatPaymentAmount(data, data.amount),
                              },
                          ]
                        : []
                }
            >
                {payment.isLoading && (
                    // The stats row, reserved: `ScreenHeader` draws it only when
                    // it has content, so without this the header grows by roughly
                    // 69 dp the moment the answer lands and shoves the outcome down.
                    <View
                        accessibilityRole="progressbar"
                        accessibilityLabel="Wczytuję dane płatności"
                        className="gap-2 border-t border-primary-foreground/25 pt-4"
                    >
                        <Skeleton className="h-3 w-1/3" />
                        <Skeleton className="h-4 w-2/3" />
                    </View>
                )}
            </ScreenHeader>

            {/* Sections run edge to edge and pay for their own inset, so the
                two states QueryState does not pad get it back here. */}
            <View
                className={cn(
                    (payment.isLoading || !!payment.error) && 'px-5 pt-5',
                )}
            >
                <QueryState
                    isLoading={payment.isLoading}
                    isError={!!payment.error}
                    onRetry={payment.refetch}
                    errorText="Nie udało się sprawdzić stanu płatności."
                    skeleton="detail"
                    loadingLabel="Sprawdzam stan płatności"
                    // A deep link and a notification both open this as the stack
                    // root, so if the session is gone the retry can never succeed
                    // and the only way out left is leaving the app.
                    secondaryAction={{
                        label: 'Wróć do płatności',
                        onPress: () =>
                            router.replace(profileRoutes.payments.format()),
                    }}
                >
                    {data && view && (
                        <>
                            <View className="px-5 pt-5">
                                <Outcome payment={data} view={view} />
                            </View>

                            {facts.length > 0 && (
                                <Group title="Szczegóły">
                                    {facts.map((fact, index) => (
                                        <Row
                                            key={fact.label}
                                            label={fact.label}
                                            value={fact.value}
                                            last={index === facts.length - 1}
                                        />
                                    ))}
                                </Group>
                            )}

                            <View className="gap-3 px-5 pt-5">
                                {canReopen && (
                                    <Button
                                        onPress={() => {
                                            // The sheet stays attached to the
                                            // app, so closing it re-reads the
                                            // answer instead of inferring it.
                                            void openCheckout(
                                                data.checkoutUrl,
                                            ).finally(
                                                () => void payment.refetch(),
                                            );
                                        }}
                                    >
                                        {view.stage === 'action-required'
                                            ? 'Dokończ płatność'
                                            : 'Otwórz stronę płatności'}
                                    </Button>
                                )}

                                <Button
                                    variant="outline"
                                    onPress={() =>
                                        router.replace(
                                            profileRoutes.payments.format(),
                                        )
                                    }
                                >
                                    Wróć do płatności
                                </Button>
                            </View>
                        </>
                    )}
                </QueryState>
            </View>
        </Screen>
    );
}
