import { View, type TextStyle } from 'react-native';
import { Stack } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { PackageOpen } from 'lucide-react-native';

import {
    EmptyState,
    Group,
    Label,
    QueryState,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { formatAmount } from '@/features/payments/presentation';
import {
    fetchHourBalances,
    fetchServiceOrders,
    type HourBalance,
    type ServiceOrder,
} from '@/features/services/api';
import {
    formatUnits,
    getBalanceStatus,
    getOrderStatus,
    splitBalances,
} from '@/features/services/presentation';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// Amounts, hours and dates are scanned down a column rather than read
// (DESIGN.md §5 point 4).
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

/**
 * Hours and extras bought outside a course.
 *
 * The learner opens this screen with one question: how much is still mine to
 * book, and by when. That figure is now a fact on the header plate instead of
 * a number spread across N cards inside a sentence, and everything below it is
 * quieter. Rank rides on the surface and on the order: pools that still hold
 * hours sit on the card, spent ones recede into the page, and no row repeats
 * the section title above it as a badge.
 *
 * Closed pools stay visible, because "where did my package go" is a real
 * question and an empty screen is not an answer to it.
 */
export default function ServicesScreen() {
    const balances = useQuery({
        queryKey: ['hour-balances'],
        queryFn: fetchHourBalances,
    });
    const orders = useQuery({
        queryKey: ['service-orders'],
        queryFn: fetchServiceOrders,
    });
    useAuthErrorSignOut(balances.error ?? orders.error);

    const refresh = () => Promise.all([balances.refetch(), orders.refetch()]);
    const isLoading = balances.isLoading || orders.isLoading;
    const isError = !!balances.error || !!orders.error;

    const { active, closed } = splitBalances(balances.data ?? []);
    const orderList = orders.data?.orders ?? [];
    const nothingAtAll =
        active.length === 0 && closed.length === 0 && orderList.length === 0;

    // A total only exists when every pool it adds up measures the same thing.
    // The catalog sells hours as "godz." and packages as "pakiet" in one school,
    // and 5 godz. + 10 pakiet is not 15 of anything: a headline built from that
    // would be a number the school never quoted. When the labels disagree the
    // header stays silent and each row carries its own count.
    const allBalances = [...active, ...closed];
    const availableUnit = shared(active.map((balance) => balance.unitLabel));
    const scheduledUnit = shared(
        allBalances.map((balance) => balance.unitLabel),
    );
    const availableUnits = active.reduce(
        (units, balance) => units + balance.availableUnits,
        0,
    );
    // Over every pool, not only the bookable ones: a pool with all of its
    // remaining hours booked reports zero available and lands in `closed`, and
    // those hours are exactly the ones this number exists to account for.
    const scheduledUnits = allBalances.reduce(
        (units, balance) => units + balance.scheduledUnits,
        0,
    );
    // ISO dates sort as strings, so the nearest deadline is simply the first.
    const nextExpiry = active
        .map((balance) => balance.expiresAt)
        .filter((date): date is string => !!date)
        .sort()[0];

    // Named once at the top when there is only one of it, which is the usual
    // case: then no row has to repeat it. When there are two, the header stays
    // silent and every row carries its own.
    const school = shared([
        ...(balances.data ?? []).map((balance) => balance.schoolName),
        ...orderList.map((order) => order.schoolName),
    ]);
    const category = shared(
        (balances.data ?? []).map((balance) => balance.category),
    );

    const stats = balances.data
        ? [
              ...(availableUnit !== undefined
                  ? [
                        {
                            label: 'Do umówienia',
                            value: formatUnits(availableUnits, availableUnit),
                        },
                    ]
                  : []),
              // Only when there is something to explain: this is the number
              // that makes "do umówienia" smaller than "kupione", and left
              // unnamed it reads as hours going missing.
              ...(scheduledUnits > 0 && scheduledUnit !== undefined
                  ? [
                        {
                            label: 'Zarezerwowane',
                            value: formatUnits(scheduledUnits, scheduledUnit),
                        },
                    ]
                  : []),
              ...(nextExpiry
                  ? [{ label: 'Ważne do', value: formatDate(nextExpiry) }]
                  : []),
          ]
        : [];

    return (
        <Screen scroll edges={['bottom']} onRefresh={refresh}>
            <Stack.Screen options={{ title: 'Usługi i godziny' }} />

            <ScreenHeader
                // A licence category is exactly what the plate is for, and only
                // when every pool names the same one. Anything else here would
                // be a letter the reader has to decode.
                plate={category}
                eyebrow={school}
                title="Godziny i usługi poza kursem"
                stats={stats}
            />

            {/* The rows run edge to edge, so the page carries no inset of its
                own and every block pays for its own. QueryState pads neither
                its skeleton nor its error, so the gutter is handed back in
                exactly those two states. */}
            <View className={cn('pb-6', (isLoading || isError) && 'px-5')}>
                {/* Both queries feed one screen, so both belong in one state:
                    an orders failure used to leave the page looking merely
                    empty (L26-MOB-B04). */}
                <QueryState
                    skeleton="list"
                    loadingLabel="Wczytuję usługi i saldo godzin"
                    isLoading={isLoading}
                    isError={isError}
                    onRetry={() => void refresh()}
                    errorText="Nie udało się wczytać usług i salda godzin."
                >
                    {nothingAtAll ? (
                        <EmptyState
                            icon={PackageOpen}
                            title="Brak dodatkowych usług"
                            description="Nie masz wykupionych godzin ani usług poza kursem. Sprzedaje je szkoła, więc poproś o nie w biurze, a pojawią się tutaj."
                        />
                    ) : (
                        <>
                            {active.length > 0 && (
                                <Group title="Godziny do umówienia">
                                    {active.map((balance, index) => (
                                        <BalanceRow
                                            key={balance.uuid}
                                            balance={balance}
                                            showSchool={!school}
                                            last={index === active.length - 1}
                                        />
                                    ))}
                                </Group>
                            )}

                            {orderList.length > 0 && (
                                <Group title="Zamówione usługi">
                                    {orderList.map((order, index) => (
                                        <OrderRow
                                            key={order.uuid}
                                            order={order}
                                            showSchool={!school}
                                            last={
                                                index === orderList.length - 1
                                            }
                                        />
                                    ))}
                                </Group>
                            )}

                            {closed.length > 0 && (
                                <View className="mt-5">
                                    {/* Deliberately not a Group: rank rides on
                                        the surface, so a spent pool stays on
                                        the page background while the ones with
                                        hours left own the card. Same hairline,
                                        one step quieter, no badge needed to
                                        say it. */}
                                    <Label className="px-5 pb-2">
                                        Zamknięte pakiety
                                    </Label>
                                    <View className="border-t border-border">
                                        {closed.map((balance) => (
                                            <ClosedRow
                                                key={balance.uuid}
                                                balance={balance}
                                                showSchool={!school}
                                            />
                                        ))}
                                    </View>
                                </View>
                            )}
                        </>
                    )}
                </QueryState>
            </View>
        </Screen>
    );
}

/**
 * A pool that still has hours in it.
 *
 * The available figure is the only number here the learner can act on, so it
 * takes the value column alone; what is booked and what is driven are history
 * and read as history. The card this replaced gave all three the same size
 * inside one sentence, which is how a learner comes to believe hours went
 * missing. Nothing says "Aktywne" either: the section title above said it once.
 */
function BalanceRow({
    balance,
    showSchool,
    last,
}: {
    balance: HourBalance;
    /** Only when the header has not already named a single school. */
    showSchool: boolean;
    last: boolean;
}) {
    const available = formatUnits(balance.availableUnits, balance.unitLabel);
    const identity = meta(
        showSchool && balance.schoolName,
        balance.category && `kat. ${balance.category}`,
    );
    // The deadline leads: it is the only part of this line the learner can
    // still lose something to.
    const history = meta(
        balance.expiresAt && `ważność do ${formatDate(balance.expiresAt)}`,
        balance.scheduledUnits > 0 &&
            `zarezerwowane: ${formatUnits(
                balance.scheduledUnits,
                balance.unitLabel,
            )}`,
        balance.usedUnits > 0 &&
            `wyjeżdżone: ${formatUnits(balance.usedUnits, balance.unitLabel)}`,
    );

    return (
        <View
            // One target for the screen reader instead of four fragments. An
            // explicit label replaces the children rather than accumulating
            // them, so every line rendered below is named here too.
            accessible
            accessibilityLabel={[
                balance.serviceName,
                `${available} do umówienia`,
                identity,
                history,
            ]
                .filter(Boolean)
                .join('. ')}
            className={cn('gap-1 px-5 py-3', !last && 'border-b border-border')}
        >
            <View className="flex-row items-baseline justify-between gap-3">
                <Text weight="bold" className="shrink">
                    {balance.serviceName}
                </Text>
                <Text weight="bold" style={TABULAR}>
                    {available}
                </Text>
            </View>

            {identity !== '' && (
                <Text className="text-caption text-muted-foreground">
                    {identity}
                </Text>
            )}

            {history !== '' && (
                <Text
                    className="text-caption text-muted-foreground"
                    style={TABULAR}
                >
                    {history}
                </Text>
            )}
        </View>
    );
}

/**
 * An extra service the learner bought, as a receipt line.
 *
 * The state sits under the amount rather than beside the quantity: what was
 * paid and what came of it are one column, and the badge that used to float
 * between the two anchored to nothing. It is a word before it is anything
 * else, so it survives a colour-blind reader and a screen reader both; only
 * an order still owed keeps full contrast.
 */
function OrderRow({
    order,
    showSchool,
    last,
}: {
    order: ServiceOrder;
    showSchool: boolean;
    last: boolean;
}) {
    const status = getOrderStatus(order);
    const amount = formatAmount(order.totalAmount, 'PLN');
    const detail = meta(
        showSchool && order.schoolName,
        formatQuantity(order),
        formatDate(order.createdAt),
    );
    const settled =
        status.variant === 'success' || status.variant === 'secondary';

    return (
        <View
            accessible
            accessibilityLabel={[
                order.serviceName,
                amount,
                status.label,
                detail,
            ]
                .filter(Boolean)
                .join('. ')}
            className={cn(
                'flex-row items-start gap-3 px-5 py-3',
                !last && 'border-b border-border',
            )}
        >
            <View className="flex-1 gap-1">
                <Text weight="bold">{order.serviceName}</Text>
                <Text
                    className="text-caption text-muted-foreground"
                    style={TABULAR}
                >
                    {detail}
                </Text>
            </View>

            <View className="items-end gap-1">
                <Text weight="bold" style={TABULAR}>
                    {amount}
                </Text>
                <Text
                    weight={settled ? 'regular' : 'bold'}
                    className={cn(
                        'text-right text-caption',
                        settled && 'text-muted-foreground',
                    )}
                >
                    {status.label}
                </Text>
            </View>
        </View>
    );
}

/**
 * A pool with nothing left in it.
 *
 * It answers one question, "where did my package go", so the status word takes
 * the value column and the figures step back into the caption. The block sits
 * on the page background instead of the card surface, which is what says these
 * are behind the reader; no row has to carry a badge repeating it.
 */
function ClosedRow({
    balance,
    showSchool,
}: {
    balance: HourBalance;
    showSchool: boolean;
}) {
    const status = getBalanceStatus(balance.status);
    // "Closed" here means nothing left to book, which a pool reaches by having
    // every remaining hour already booked as well as by expiring. Those booked
    // and driven hours are the reason the pool shows zero, so dropping them is
    // how a learner ends up certain that hours were stolen.
    const detail = meta(
        showSchool && balance.schoolName,
        balance.category && `kat. ${balance.category}`,
        `kupione: ${formatUnits(balance.purchasedUnits, balance.unitLabel)}`,
        balance.scheduledUnits > 0 &&
            `zarezerwowane: ${formatUnits(balance.scheduledUnits, balance.unitLabel)}`,
        balance.usedUnits > 0 &&
            `wyjeżdżone: ${formatUnits(balance.usedUnits, balance.unitLabel)}`,
        balance.expiresAt && `ważność do ${formatDate(balance.expiresAt)}`,
    );

    return (
        <View
            accessible
            accessibilityLabel={[
                balance.serviceName,
                status.label,
                detail,
            ].join('. ')}
            className="flex-row items-start gap-3 border-b border-border px-5 py-3"
        >
            <View className="flex-1 gap-1">
                <Text weight="bold">{balance.serviceName}</Text>
                <Text
                    className="text-caption text-muted-foreground"
                    style={TABULAR}
                >
                    {detail}
                </Text>
            </View>
            <Text className="text-right text-caption text-muted-foreground">
                {status.label}
            </Text>
        </View>
    );
}

/**
 * Quantity with its unit, without declining a noun the backend sent in the
 * singular.
 *
 * `unit_label` is free text a school types once ("pakiet", "dzień", "godz."),
 * so `${quantity} ${unitLabel}` rendered "2 pakiet" and "3 dzień". The times
 * sign is how a receipt writes this in Polish and it leaves the noun alone;
 * "szt." only stands in when the school named no unit at all, and it is an
 * abbreviation, so it takes no plural either.
 */
function formatQuantity(order: ServiceOrder): string {
    return order.unitLabel
        ? `${order.quantity} × ${order.unitLabel}`
        : `${order.quantity} szt.`;
}

/** Joins the parts that have something to say, in the app's own separator. */
function meta(...parts: (string | false | null)[]): string {
    return parts.filter(Boolean).join(' · ');
}

/**
 * The one value a list agrees on, or `undefined` when it does not.
 *
 * Two schools or two licence categories on one screen turn a header fact into
 * a guess, so the header stays silent and the rows carry it instead. With one
 * of each, the header says it once and the rows stop repeating it.
 */
function shared(values: readonly (string | null)[]): string | undefined {
    const distinct = new Set(
        values.filter((value): value is string => !!value),
    );
    return distinct.size === 1 ? distinct.values().next().value : undefined;
}
