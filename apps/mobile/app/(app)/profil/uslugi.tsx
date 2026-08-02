import { View } from 'react-native';
import { Stack } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { PackageOpen } from 'lucide-react-native';

import {
    Badge,
    Card,
    EmptyState,
    Heading,
    QueryState,
    Screen,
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
    describeBalance,
    formatUnits,
    getBalanceStatus,
    getOrderStatus,
    splitBalances,
} from '@/features/services/presentation';
import { formatDate } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * Hours and extras bought outside a course.
 *
 * Balances with hours left come first, because they are the only thing here the
 * learner can act on - the rest is a receipt. Closed pools stay visible below:
 * "where did my package go" is a real question and an empty screen is not an
 * answer to it.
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

    const groups = balances.data
        ? splitBalances(balances.data)
        : { active: [], closed: [] };
    const orderList = orders.data?.orders ?? [];
    const nothingAtAll = balances.data?.length === 0 && orderList.length === 0;

    return (
        <Screen scroll edges={['bottom']} className="gap-6 p-6">
            <Stack.Screen
                options={{ headerShown: true, title: 'Usługi i godziny' }}
            />

            {/* Both queries feed one section, so both belong in one state: an
                orders failure used to leave the page looking merely empty
                (L26-MOB-B04). */}
            <QueryState
                isLoading={balances.isLoading || orders.isLoading}
                isError={!!balances.error || !!orders.error}
                onRetry={() => {
                    balances.refetch();
                    orders.refetch();
                }}
                errorText="Nie udało się wczytać usług i salda godzin."
            >
                {nothingAtAll ? (
                    <EmptyState
                        icon={PackageOpen}
                        title="Brak dodatkowych usług"
                        description="Nie masz wykupionych godzin ani usług poza kursem. Pojawią się tu, gdy szkoła je sprzeda."
                    />
                ) : (
                    <View className="gap-6">
                        {groups.active.length > 0 ? (
                            <Section title="Godziny do wykorzystania">
                                {groups.active.map((balance) => (
                                    <BalanceCard
                                        key={balance.uuid}
                                        balance={balance}
                                    />
                                ))}
                            </Section>
                        ) : null}

                        {orderList.length > 0 ? (
                            <Section title="Zamówione usługi">
                                {orderList.map((order) => (
                                    <OrderCard key={order.uuid} order={order} />
                                ))}
                            </Section>
                        ) : null}

                        {groups.closed.length > 0 ? (
                            <Section title="Zamknięte pakiety">
                                {groups.closed.map((balance) => (
                                    <BalanceCard
                                        key={balance.uuid}
                                        balance={balance}
                                    />
                                ))}
                            </Section>
                        ) : null}
                    </View>
                )}
            </QueryState>
        </Screen>
    );
}

function Section({
    title,
    children,
}: {
    title: string;
    children: React.ReactNode;
}) {
    return (
        <View className="gap-3">
            <Heading className="text-lg">{title}</Heading>
            {children}
        </View>
    );
}

function BalanceCard({ balance }: { balance: HourBalance }) {
    const status = getBalanceStatus(balance.status);

    return (
        <Card className="gap-2">
            <View className="flex-row items-start justify-between gap-2">
                <View className="flex-1 gap-0.5">
                    <Text weight="bold">{balance.serviceName}</Text>
                    <Text className="text-xs text-muted-foreground">
                        {[
                            balance.schoolName,
                            balance.category ? `kat. ${balance.category}` : '',
                        ]
                            .filter(Boolean)
                            .join(' · ')}
                    </Text>
                </View>
                <Badge variant={status.variant}>{status.label}</Badge>
            </View>

            <Text className="text-sm">{describeBalance(balance)}</Text>

            <Text className="text-xs text-muted-foreground">
                {`Kupione: ${formatUnits(
                    balance.purchasedUnits,
                    balance.unitLabel,
                )}`}
                {balance.expiresAt
                    ? ` · ważne do ${formatDate(balance.expiresAt)}`
                    : ''}
            </Text>
        </Card>
    );
}

function OrderCard({ order }: { order: ServiceOrder }) {
    const status = getOrderStatus(order);

    return (
        <Card className="gap-2">
            <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1 gap-0.5">
                    <Text weight="bold">{order.serviceName}</Text>
                    <Text className="text-xs text-muted-foreground">
                        {`${order.schoolName} · ${formatDate(order.createdAt)}`}
                    </Text>
                </View>
                <Text weight="bold">
                    {formatAmount(order.totalAmount, 'PLN')}
                </Text>
            </View>

            <Badge variant={status.variant}>{status.label}</Badge>

            <Text className="text-xs text-muted-foreground">
                {`${order.quantity} ${order.unitLabel || 'szt.'}`}
            </Text>
        </Card>
    );
}
