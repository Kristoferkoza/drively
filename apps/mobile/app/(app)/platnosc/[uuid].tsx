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
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * The facts under the outcome: what the charge was for, and when it moved.
 *
 * A field the server left empty leaves no row behind. An empty value is a label
 * pointing at nothing, and on a screen about money that reads as a fact lost
 * rather than a fact absent.
 *
 * `formatDateTime` answers in Warsaw wall-clock, the same hour the payment row
 * this screen was opened from prints (L26-MOB-B01), and returns an empty string
 * for a date it cannot parse, which the same filter removes. It keeps the time
 * of day, which the header stat could not: a 17-glyph value fits in a row, not
 * in a narrow header column on a 320 dp device.
 */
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

/**
 * What the server says happened: a tone, a glyph and a sentence.
 *
 * The tone comes from the payment module's own status table
 * (`getPaymentStatus`, the mobile mirror of the web labels), and the glyph from
 * `Badge` itself. The tone-to-glyph map lives there and only there (DESIGN.md
 * §5 "Kolor i status"), so this screen holds no copy of it: a private copy
 * would keep rendering yesterday's glyph the day somebody edits the shared one,
 * and the two platforms would disagree about a status without anyone touching
 * this file. That is also why a cancelled or expired session shows no glyph
 * here: the status table calls that state `secondary`, and `secondary` carries
 * none on either platform.
 *
 * Three things say the same thing, so none of them carries it alone: the status
 * label, the sentence under it, and the colour. Colour is never the only signal
 * (DESIGN.md §5).
 *
 * A refund is named in the module's own words, which distinguish a full one
 * from a partial one. The badge above keeps reporting the *session*, which
 * still reads "Opłacone" after money came back, on web as well, so the refund
 * has to be said in words or the card shows a success and a number and leaves
 * the reader to reconcile them.
 */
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

/**
 * Where a payment lands after the learner leaves for the provider.
 *
 * Reachable as a deep link (`drively://platnosc/<uuid>`) and from the payment
 * list. The screen never decides anything itself: it asks the server what the
 * session looks like now, because the return from the provider is not proof of
 * payment - only the webhook is.
 *
 * Three things bring it up to date: coming back to the foreground (which is
 * what returning from the browser looks like), a backing-off poll while the
 * answer is still pending, and the pull people try first on a screen whose
 * whole job is asking the server again.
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

    const data = payment.data;
    const view = data ? getCheckoutView(data) : null;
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
                    // The stats row, reserved. `stats` is empty for the whole
                    // of the fetch and `ScreenHeader` draws that row only when
                    // it has something to put in it, so without this the header
                    // grows by roughly 69 dp the moment the answer lands and
                    // shoves the outcome down under the thumb that was reaching
                    // for it. `QueryState` cannot do this job: it replaces its
                    // children, and the header stands above it in every state.
                    // The complaint screen reserves the same row the same way
                    // for the same object.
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
                    // A deep link and a notification both open this screen as
                    // the root of the stack, so there is no back arrow behind
                    // it. If the session is gone the retry can never succeed,
                    // and the only way out left is leaving the app
                    // (QA-MOBILE-029).
                    secondaryAction={{
                        label: 'Wróć do płatności',
                        onPress: () => router.replace('/profil/platnosci'),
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
                                            // app, so closing it lands back
                                            // here and the answer is re-read at
                                            // once - never inferred from the
                                            // fact that it closed.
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
                                        router.replace('/profil/platnosci')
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
