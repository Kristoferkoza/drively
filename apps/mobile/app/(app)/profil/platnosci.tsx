import { useState } from 'react';
import { Alert, Linking, Pressable, View, type TextStyle } from 'react-native';
import { Stack, router } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, Receipt } from 'lucide-react-native';

import {
    Badge,
    Button,
    Card,
    EmptyState,
    Group,
    Heading,
    Label,
    QueryState,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import {
    cancelSubscription,
    fetchPayments,
    fetchSubscriptions,
    type Payment,
    type PaymentSubscription,
} from '@/features/payments/api';
import {
    canComplain,
    formatAmount,
    formatPaymentAmount,
    getBillingPeriodLabel,
    getComplaintStatusLabel,
    getPaymentDetail,
    getPaymentStatus,
    getSubscriptionDetail,
    getSubscriptionStatus,
} from '@/features/payments/presentation';
import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/cn';
import { formatDate, formatDateTime, toWarsawISODate } from '@/lib/date';
import { plural } from '@/lib/plural';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

// Amounts and dates are scanned down a column rather than read (DESIGN.md §5
// point 4). React Native takes this as a style, never as a class.
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

/**
 * The learner's money: what is still being taken, and what already was.
 *
 * Two questions bring somebody here, in that order: "is anything going to
 * charge me again" and "did that payment go through". So a standing charge and
 * an unfinished checkout stay at the top as cards, each being an object with a
 * decision attached, and everything already settled becomes a ledger of rows
 * underneath. A receipt is one line: what, when, how much. Its sale documents
 * and its complaint live one tap deeper, because a button on every row
 * multiplies chrome by the length of the history and drowns the one row that
 * actually needs attention.
 */
export default function PaymentsScreen() {
    // One receipt open at a time. The reader is looking at a single payment,
    // not comparing panels, and the ledger stays scannable while they do.
    const [openPayment, setOpenPayment] = useState<string | null>(null);

    const payments = useQuery({
        queryKey: ['payments'],
        queryFn: fetchPayments,
    });
    const subscriptions = useQuery({
        queryKey: ['payment-subscriptions'],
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

    // Only payments that actually went through, and only the moment they did.
    // Reducing over every checkout session put a FAILED or still-PENDING
    // attempt's date under the words "Ostatnia płatność", which asserts money
    // moved on a day it did not, at the top of the screen and in the most
    // authoritative slot on it.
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

            {/* No plate: a payment history has no short fact to put on one,
                and an initial taken from a name would be decoration, which is
                the case the owner has already rejected. The plate's job here
                falls to the first stat, which answers the question the screen
                was opened for before a finger touches the glass. */}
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

/**
 * A payment the provider has not finished with, and so the only kind that can
 * still be pushed forward from here.
 */
function isUnsettled(payment: Payment): boolean {
    const { variant } = getPaymentStatus(payment.status);
    return variant === 'pending' || variant === 'warning';
}

function isRenewing(subscription: PaymentSubscription): boolean {
    return subscription.status === 'ACTIVE' && !subscription.cancelAtPeriodEnd;
}

/** Still charging, then still granting access, then a problem, then over. */
function chargeRank(subscription: PaymentSubscription): number {
    if (isRenewing(subscription)) return 0;
    if (subscription.status === 'ACTIVE') return 1;
    if (subscription.status === 'PAST_DUE') return 2;
    return 3;
}

/**
 * What is still going to be taken, in the backend's own numbers.
 *
 * One charge is named with its price and its period; several are only counted.
 * Adding them up would print a number nobody sent: a monthly plan and a yearly
 * one share no denominator, and this client names amounts rather than deriving
 * them.
 */
function recurringSummary(renewing: PaymentSubscription[]): string {
    if (renewing.length === 0) return 'brak';
    if (renewing.length > 1) {
        return `${renewing.length} ${plural(
            renewing.length,
            'subskrypcja',
            'subskrypcje',
            'subskrypcji',
        )}`;
    }

    const only = renewing[0];
    return `${formatAmount(only.amount, only.currency)} ${getBillingPeriodLabel(
        only.billingPeriod,
    )}`;
}

/** Whether opening a row would show anything at all. */
function hasDetails(payment: Payment): boolean {
    return (
        payment.sourceLabel !== '' ||
        payment.complaints.length > 0 ||
        canComplain(payment) ||
        payment.billingDocuments.some((document) => document.downloadUrl)
    );
}

/**
 * A checkout the provider has not finished with.
 *
 * It gets a card because it is a decision rather than a record: the learner is
 * here to find out whether the money went through, only the server can say
 * (`checkoutState.ts`), and the card's one action is to go and ask it.
 */
function UnsettledPayment({
    payment,
    marker,
}: {
    payment: Payment;
    marker: boolean;
}) {
    const status = getPaymentStatus(payment.status);
    const detail = getPaymentDetail(payment);

    return (
        <Card
            weight={marker ? 'hero' : 'plain'}
            marker={marker}
            className="gap-2"
        >
            <Badge variant={status.variant}>{status.label}</Badge>
            <Text weight="bold">{payment.productName}</Text>
            <Heading className="text-title" style={TABULAR}>
                {formatPaymentAmount(payment, payment.amount)}
            </Heading>
            <Text
                className="text-caption text-muted-foreground"
                style={TABULAR}
            >
                {formatDateTime(payment.completedAt ?? payment.createdAt)}
            </Text>
            {detail !== '' && (
                <Text className="text-dense text-muted-foreground">
                    {detail}
                </Text>
            )}

            <PaymentDetails payment={payment} />

            <Button
                className="mt-1"
                onPress={() => router.push(`/platnosc/${payment.uuid}`)}
            >
                Sprawdź stan płatności
            </Button>
        </Card>
    );
}

/**
 * One settled payment as a line of a ledger.
 *
 * Nothing is repeated on every row: the badge marks the exceptions, and the
 * settled majority carries only its name, its moment and its amount, so the
 * charge that failed is visible from across the list instead of being one grey
 * box among twelve. The sale document and the complaint open on tap, which is
 * the only way a history of any length keeps them without a wall of buttons.
 */
function PaymentRow({
    payment,
    expanded,
    onToggle,
    last,
}: {
    payment: Payment;
    expanded: boolean;
    onToggle: () => void;
    last: boolean;
}) {
    const colors = useThemeColors();
    const status = getPaymentStatus(payment.status);
    const refunded = payment.refundedAmount > 0;
    // The rule of this list, and therefore the thing that says nothing: a chip
    // on every row carries no information.
    const settled = status.variant === 'success' && !refunded;
    // A refund keeps the session's own "Opłacone" badge, on web as well, so a
    // badge here would contradict the line under it. Words carry that case.
    const badged = !settled && !refunded;
    const detail = getPaymentDetail(payment);
    // `getPaymentDetail` falls back to the source label when nothing went
    // wrong. That is context and waits in the panel; a failure reason or a
    // refund belongs on the row itself.
    const note = detail === payment.sourceLabel ? '' : detail;
    // Money that never left the account does not join the column of money that
    // did. The badge beside it says so in words, so the tone is never the only
    // signal (DESIGN.md §5). Named statuses only: a status this build does not
    // know keeps the normal treatment rather than being greyed out on a guess.
    const moved =
        payment.status !== 'FAILED' &&
        payment.status !== 'CANCELLED' &&
        payment.status !== 'EXPIRED';
    const openable = hasDetails(payment);

    const when = formatDateTime(payment.completedAt ?? payment.createdAt);
    const amount = formatPaymentAmount(payment, payment.amount);
    const readAs = [
        payment.productName,
        when,
        amount,
        settled ? '' : status.label,
        note,
    ]
        .filter(Boolean)
        .join('. ');

    const body = (
        <View className="flex-row items-start gap-3 px-5 py-3">
            <View className="flex-1 gap-1">
                <Text>{payment.productName}</Text>
                <Text
                    className="text-caption text-muted-foreground"
                    style={TABULAR}
                >
                    {when}
                </Text>
                {badged && (
                    <Badge variant={status.variant}>{status.label}</Badge>
                )}
                {note !== '' && (
                    <Text
                        className={cn(
                            'text-dense',
                            payment.status === 'FAILED'
                                ? 'text-destructive'
                                : 'text-muted-foreground',
                        )}
                    >
                        {note}
                    </Text>
                )}
            </View>

            <View className="flex-row items-center gap-2">
                <Text
                    weight="bold"
                    className={cn(!moved && 'text-muted-foreground')}
                    style={TABULAR}
                >
                    {amount}
                </Text>
                {openable &&
                    (expanded ? (
                        <ChevronUp
                            size={18}
                            color={colors['muted-foreground']}
                        />
                    ) : (
                        <ChevronDown
                            size={18}
                            color={colors['muted-foreground']}
                        />
                    ))}
            </View>
        </View>
    );

    return (
        <View className={cn(!last && 'border-b border-border')}>
            {openable ? (
                <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                    accessibilityLabel={readAs}
                    accessibilityHint="Otwiera szczegóły płatności"
                    onPress={onToggle}
                    className="active:bg-muted"
                >
                    {body}
                </Pressable>
            ) : (
                // One target for the screen reader instead of four fragments.
                <View accessible accessibilityLabel={readAs}>
                    {body}
                </View>
            )}

            {openable && expanded && (
                <View className="gap-2 border-t border-border bg-muted px-5 py-4">
                    {payment.sourceLabel !== '' && (
                        <Text className="text-dense text-muted-foreground">
                            {payment.sourceLabel}
                        </Text>
                    )}
                    <PaymentDetails payment={payment} />
                </View>
            )}
        </View>
    );
}

/**
 * What a payment carries besides its own number: the sale documents, the
 * complaints already filed, and filing another one.
 *
 * Both arrays are the full history the backend keeps, newest first. A session
 * can legally carry more than one sale document (a receipt and an invoice) and
 * more than one complaint, a second ticket being a supported path once the
 * first is no longer open (`canComplain`). Reading only the first element used
 * to erase an earlier complaint's resolution note and granted refund the
 * moment a second one was filed.
 *
 * The sale document is a link out rather than an in-app viewer: it is a PDF
 * issued by the provider, and the phone's own reader handles it better than
 * anything worth building here.
 */
function PaymentDetails({ payment }: { payment: Payment }) {
    const documents = payment.billingDocuments.filter(
        (billingDocument) => billingDocument.downloadUrl,
    );

    return (
        <>
            {payment.complaints.map((complaint) => (
                <Text
                    key={complaint.uuid}
                    className="text-dense text-muted-foreground"
                >
                    {`Reklamacja: ${getComplaintStatusLabel(complaint.status)}${
                        complaint.resolutionNote
                            ? ` · ${complaint.resolutionNote}`
                            : ''
                    }`}
                </Text>
            ))}

            {documents.map((document) => (
                <Button
                    key={document.uuid}
                    variant="outline"
                    size="sm"
                    className="self-start"
                    onPress={() => void Linking.openURL(document.downloadUrl)}
                >
                    {`Dokument ${document.number}`}
                </Button>
            ))}

            {canComplain(payment) && (
                <Button
                    variant="ghost"
                    size="sm"
                    className="self-start"
                    onPress={() =>
                        router.push(`/profil/reklamacja/${payment.uuid}`)
                    }
                >
                    Zgłoś reklamację
                </Button>
            )}
        </>
    );
}

/**
 * A recurring charge, with the one thing the learner comes here for: stopping
 * it.
 *
 * Cancelling ends the subscription at the end of the period they already paid
 * for, not on the spot, so the confirmation says which date access actually
 * runs to. Getting that wrong in either direction is a support ticket: "you
 * took my money" or "you cut me off early".
 *
 * The weight of the card is the state. The plan that still charges is raised
 * and wears its price as a headline; one that has ended sinks into the muted
 * surface and only names what happened.
 */
function SubscriptionItem({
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
                queryKey: ['payment-subscriptions'],
            });
        },
        onError: () =>
            setError('Nie udało się anulować subskrypcji. Spróbuj ponownie.'),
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
                    {error && (
                        <Text
                            className="text-dense text-destructive"
                            accessibilityRole="alert"
                        >
                            {error}
                        </Text>
                    )}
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
                            <Badge variant="secondary">Anulowana</Badge>
                            <Text className="text-dense text-muted-foreground">
                                {`Dostęp masz jeszcze do ${endsOn}.`}
                            </Text>
                        </>
                    ) : (
                        // Cancelled, expired or unpaid. None of these renews,
                        // so there is nothing left to cancel here: the badge
                        // and this line are the whole story (QA-MOBILE-011,
                        // where this branch used to fall through to the
                        // "renews" copy and read a dead subscription as a
                        // healthy one).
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
