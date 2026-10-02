import { useState } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Receipt } from 'lucide-react-native';

import {
    EmptyState,
    Group,
    Label,
    QueryState,
    Screen,
    ScreenHeader,
} from '@/components/ui';
import { PaymentRow, UnsettledPayment } from '@/features/payments/PaymentRow';
import {
    SubscriptionItem,
    isRenewing,
} from '@/features/payments/SubscriptionItem';
import {
    fetchPayments,
    fetchSubscriptions,
    type Payment,
    type PaymentSubscription,
} from '@/features/payments/api';
import {
    formatAmount,
    getBillingPeriodLabel,
    getPaymentStatus,
} from '@/features/payments/presentation';
import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/cn';
import { formatDate, toWarsawISODate } from '@/lib/date';
import { plural } from '@/lib/plural';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// Two questions bring somebody here: is anything going to charge me again, and did
// that payment go through. So standing charges and unfinished checkouts stay at the
// top as cards, and everything settled becomes a ledger of rows.
export default function PaymentsScreen() {
    // One receipt open at a time. The reader is looking at a single payment,
    // not comparing panels, and the ledger stays scannable while they do.
    const [openPayment, setOpenPayment] = useState<string | null>(null);

    const payments = useQuery({
        queryKey: keys.payments.all,
        queryFn: fetchPayments,
    });
    const subscriptions = useQuery({
        queryKey: keys.payments.subscriptions,
        queryFn: fetchSubscriptions,
    });
    useAuthErrorSignOut(payments.error ?? subscriptions.error);

    const paymentList = payments.data ?? [];
    // Exactly the payments the old card gave a "Sprawdź stan płatności" button
    // to, hoisted out of the history: they are the only ones with anything
    // left to do, and the server is the only thing that can answer them.
    const unsettled = paymentList.filter(isUnsettled);
    const history = paymentList.filter((payment) => !isUnsettled(payment));

    // Whatever still takes money comes first. A plan cancelled two years ago
    // must not push the live one below the fold.
    const subscriptionList = [...(subscriptions.data ?? [])].sort(
        (a, b) => chargeRank(a) - chargeRank(b),
    );
    const renewing = subscriptionList.filter(isRenewing);

    const openComplaints = paymentList.filter((payment) =>
        payment.complaints.some(
            (complaint) =>
                complaint.status === 'NEW' || complaint.status === 'IN_REVIEW',
        ),
    ).length;

    // Only payments that went through, and only the moment they did. Reducing over
    // every session put a failed attempt's date under the last-payment heading,
    // asserting money moved on a day it did not.
    const lastPaymentAt = paymentList.reduce((latest, payment) => {
        if (getPaymentStatus(payment.status).variant !== 'success') {
            return latest;
        }
        const at = Date.parse(payment.completedAt || payment.createdAt);
        return Number.isNaN(at) ? latest : Math.max(latest, at);
    }, 0);

    // The three facts worth reading before any scrolling. A query that has not
    // answered contributes nothing: "brak" built from a failed request would be
    // an answer the server never gave, and here that answer is about money.
    const stats = [
        ...(subscriptions.data
            ? [{ label: 'Cykliczne', value: recurringSummary(renewing) }]
            : []),
        ...(lastPaymentAt > 0
            ? [
                  {
                      label: 'Ostatnia płatność',
                      value: formatDate(
                          toWarsawISODate(new Date(lastPaymentAt)),
                      ),
                  },
              ]
            : []),
        // Only when there is one. A row of zeroes is the same noise as a chip
        // on every line: it marks the rule instead of the exception.
        ...(openComplaints > 0
            ? [{ label: 'Reklamacje', value: `${openComplaints} w toku` }]
            : []),
    ];

    // One marker per screen (DESIGN.md §5 point 2). It goes on whatever is
    // live right now, and an unfinished payment outranks a standing charge.
    const marked =
        unsettled.length > 0
            ? 'payment'
            : renewing.length > 0
              ? 'subscription'
              : 'none';

    return (
        <Screen
            scroll
            edges={['bottom']}
            className="pb-8"
            // The gesture people try first on a list they are waiting on, and
            // this is the screen where somebody waits for money to settle.
            onRefresh={() =>
                Promise.all([payments.refetch(), subscriptions.refetch()])
            }
        >
            <Stack.Screen options={{ title: 'Płatności' }} />

            {/* No plate: a payment history has no short fact for one; the first stat answers the
                question the screen was opened for. */}
            <ScreenHeader
                eyebrow="Twoje konto"
                title="Płatności"
                stats={stats}
            />

            {/* Sections run edge to edge and pay for their own inset, so the
                two states QueryState does not pad get it back here. */}
            <View
                className={cn(
                    (subscriptions.isLoading || !!subscriptions.error) &&
                        'px-5 pt-5',
                )}
            >
                {/* A failed load must not vanish: a recurring charge is the one
                    thing here that takes money again, so a silent empty would
                    hide exactly what the learner needs to see and cancel. */}
                <QueryState
                    isLoading={subscriptions.isLoading}
                    isError={!!subscriptions.error}
                    onRetry={subscriptions.refetch}
                    errorText="Nie udało się wczytać subskrypcji."
                    loadingLabel="Wczytuję subskrypcje"
                >
                    {subscriptionList.length > 0 && (
                        <View className="mt-5">
                            <Label className="px-5 pb-2">Subskrypcje</Label>
                            <View className="gap-3 px-5">
                                {subscriptionList.map((subscription, index) => (
                                    <SubscriptionItem
                                        key={subscription.uuid}
                                        subscription={subscription}
                                        marker={
                                            marked === 'subscription' &&
                                            index === 0
                                        }
                                    />
                                ))}
                            </View>
                        </View>
                    )}
                </QueryState>
            </View>

            <View
                className={cn(
                    (payments.isLoading || !!payments.error) && 'px-5 pt-5',
                )}
            >
                <QueryState
                    skeleton="list"
                    loadingLabel="Wczytuję płatności"
                    isLoading={payments.isLoading}
                    isError={!!payments.error}
                    onRetry={payments.refetch}
                    errorText="Nie udało się wczytać płatności."
                >
                    {paymentList.length === 0 ? (
                        // Nothing here is actionable, so the description
                        // teaches the model instead of offering a button that
                        // would go nowhere.
                        <EmptyState
                            icon={Receipt}
                            title="Brak płatności"
                            description={`Nie masz jeszcze żadnej płatności w ${BRAND_NAME}. Kurs, pakiet godzin albo dostęp do teorii pojawi się tutaj razem z dokumentem sprzedaży, a stąd zgłosisz reklamację i zatrzymasz subskrypcję.`}
                        />
                    ) : (
                        <>
                            {unsettled.length > 0 && (
                                <View className="mt-5">
                                    <Label className="px-5 pb-2">W toku</Label>
                                    <View className="gap-3 px-5">
                                        {unsettled.map((payment, index) => (
                                            <UnsettledPayment
                                                key={payment.uuid}
                                                payment={payment}
                                                marker={
                                                    marked === 'payment' &&
                                                    index === 0
                                                }
                                            />
                                        ))}
                                    </View>
                                </View>
                            )}

                            {history.length > 0 && (
                                <Group title="Historia">
                                    {history.map((payment, index) => (
                                        <PaymentRow
                                            key={payment.uuid}
                                            payment={payment}
                                            expanded={
                                                openPayment === payment.uuid
                                            }
                                            onToggle={() =>
                                                setOpenPayment((current) =>
                                                    current === payment.uuid
                                                        ? null
                                                        : payment.uuid,
                                                )
                                            }
                                            last={index === history.length - 1}
                                        />
                                    ))}
                                </Group>
                            )}
                        </>
                    )}
                </QueryState>
            </View>
        </Screen>
    );
}

/** The only kind that can still be pushed forward from here. */
function isUnsettled(payment: Payment): boolean {
    const { variant } = getPaymentStatus(payment.status);
    return variant === 'pending' || variant === 'warning';
}

/** Still charging, then still granting access, then a problem, then over. */
function chargeRank(subscription: PaymentSubscription): number {
    if (isRenewing(subscription)) return 0;
    if (subscription.status === 'ACTIVE') return 1;
    if (subscription.status === 'PAST_DUE') return 2;
    return 3;
}

// One charge is named with its price and period, several are only counted:
// a monthly plan and a yearly one share no denominator, so a sum would print a
// number nobody sent.
function recurringSummary(renewing: PaymentSubscription[]): string {
    if (renewing.length > 1) {
        return `${renewing.length} ${plural(
            renewing.length,
            'subskrypcja',
            'subskrypcje',
            'subskrypcji',
        )}`;
    }

    const [only] = renewing;
    if (!only) return 'brak';
    return `${formatAmount(only.amount, only.currency)} ${getBillingPeriodLabel(
        only.billingPeriod,
    )}`;
}
