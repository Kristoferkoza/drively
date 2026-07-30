import { View } from 'react-native';
import { Link, Stack } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react-native';

import {
    Badge,
    Card,
    Heading,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { formatAmount } from '@/features/payments/presentation';
import { fetchSchoolFinances } from '@/features/schoolFinances/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * The school's money on a phone.
 *
 * The panel answers this with a revenue chart, per-category totals, a payment
 * list and a settlement breakdown. Those are desk material. What an owner checks
 * between lessons is narrower: did this month work out, and is anybody late. So
 * this screen leads with the month, then the debt, then the all-time total, and
 * links out to the offer rather than repeating the price list here.
 */
export default function SchoolFinancesScreen() {
    const access = useSchoolAccess('finances:view');
    // Reaching the price list is a separate key from reading the takings: a
    // bookkeeper may see the money without being allowed to change what the
    // school sells. Asking for it here keeps the link from leading to a refusal.
    const pricing = useSchoolAccess('pricing:view');
    const schoolUuid = access.schoolUuid;

    const finances = useQuery({
        queryKey: ['school-finances', schoolUuid],
        queryFn: () => fetchSchoolFinances(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(finances.error);

    const summary = finances.data;

    return (
        <Screen scroll edges={['bottom']} className="gap-6 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Finanse' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do finansów szkoły."
            >
                <QueryState
                    isLoading={finances.isLoading}
                    isError={!!finances.error}
                    onRetry={finances.refetch}
                    errorText="Nie udało się wczytać finansów."
                >
                    {summary ? (
                        <View className="gap-6">
                            <View className="gap-3">
                                <Heading className="text-lg">
                                    Ten miesiąc
                                </Heading>
                                <Card className="gap-3">
                                    <View className="gap-1">
                                        <Text className="text-sm text-muted-foreground">
                                            Wpłaty kursantów
                                        </Text>
                                        <Text
                                            weight="bold"
                                            className="text-2xl"
                                        >
                                            {formatAmount(
                                                summary.monthlyRevenue,
                                                'PLN',
                                            )}
                                        </Text>
                                    </View>
                                    <Row
                                        label="Dla szkoły"
                                        value={formatAmount(
                                            summary.monthlySellerAmount,
                                            'PLN',
                                        )}
                                    />
                                    <Row
                                        label="Prowizja Drively"
                                        value={formatAmount(
                                            summary.monthlyPlatformFeeAmount,
                                            'PLN',
                                        )}
                                    />
                                </Card>
                            </View>

                            <View className="gap-3">
                                <Heading className="text-lg">
                                    Do zapłaty
                                </Heading>
                                <Card className="gap-2">
                                    <Row
                                        label="Nierozliczone"
                                        value={formatAmount(
                                            summary.outstandingAmount,
                                            'PLN',
                                        )}
                                    />
                                    <Row
                                        label="Opłacone płatności"
                                        value={String(summary.paidCount)}
                                    />
                                    <View className="flex-row items-center justify-between gap-3">
                                        <Text className="text-sm text-muted-foreground">
                                            Po terminie
                                        </Text>
                                        {summary.overdueCount > 0 ? (
                                            <Badge variant="warning">
                                                {String(summary.overdueCount)}
                                            </Badge>
                                        ) : (
                                            <Text className="text-sm">0</Text>
                                        )}
                                    </View>
                                </Card>
                            </View>

                            <View className="gap-3">
                                <Heading className="text-lg">
                                    Od początku
                                </Heading>
                                <Card className="gap-2">
                                    <Row
                                        label="Wpłaty kursantów"
                                        value={formatAmount(
                                            summary.totalRevenue,
                                            'PLN',
                                        )}
                                    />
                                    <Row
                                        label="Dla szkoły"
                                        value={formatAmount(
                                            summary.totalSellerAmount,
                                            'PLN',
                                        )}
                                    />
                                </Card>
                            </View>

                            {pricing.allowed ? (
                                <Link href="/szkola/oferta" asChild>
                                    <Card
                                        className="flex-row items-center justify-between gap-3"
                                        accessibilityRole="button"
                                    >
                                        <View className="flex-1 gap-1">
                                            <Text weight="bold">Oferta</Text>
                                            <Text className="text-sm text-muted-foreground">
                                                Ceny kursów i to, czy dają się
                                                porównać w wyszukiwarce.
                                            </Text>
                                        </View>
                                        <ChevronRight
                                            size={20}
                                            className="text-muted-foreground"
                                        />
                                    </Card>
                                </Link>
                            ) : null}

                            <Text className="text-xs text-muted-foreground">
                                Wykresy, zestawienie po kategoriach i
                                rozliczenia z Drively są w panelu na komputerze.
                            </Text>
                        </View>
                    ) : null}
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <View className="flex-row justify-between gap-3">
            <Text className="text-sm text-muted-foreground">{label}</Text>
            <Text className="flex-1 text-right text-sm">{value}</Text>
        </View>
    );
}
