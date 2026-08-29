import { View } from 'react-native';
import { Link, Stack } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react-native';

import {
    Badge,
    Card,
    DetailRow,
    Heading,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { fetchSchoolFinances } from '@/features/schoolFinances/api';
import { formatPlnAmount } from '@/lib/money';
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
            <Stack.Screen options={{ title: 'Finanse' }} />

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
                    {summary && (
                        <View className="gap-6">
                            <View className="gap-3">
                                <Heading className="text-section">
                                    Ten miesiąc
                                </Heading>
                                <Card className="gap-3">
                                    <View className="gap-1">
                                        <Text className="text-dense text-muted-foreground">
                                            Wpłaty kursantów
                                        </Text>
                                        <Text
                                            weight="bold"
                                            className="text-display"
                                        >
                                            {formatPlnAmount(
                                                summary.monthlyRevenue,
                                                'PLN',
                                            )}
                                        </Text>
                                    </View>
                                    <DetailRow
                                        label="Dla szkoły"
                                        value={formatPlnAmount(
                                            summary.monthlySellerAmount,
                                            'PLN',
                                        )}
                                    />
                                    <DetailRow
                                        label="Prowizja Drively"
                                        value={formatPlnAmount(
                                            summary.monthlyPlatformFeeAmount,
                                            'PLN',
                                        )}
                                    />
                                </Card>
                            </View>

                            <View className="gap-3">
                                <Heading className="text-section">
                                    Do zapłaty
                                </Heading>
                                <Card className="gap-2">
                                    <DetailRow
                                        label="Nierozliczone"
                                        value={formatPlnAmount(
                                            summary.outstandingAmount,
                                            'PLN',
                                        )}
                                    />
                                    <DetailRow
                                        label="Opłacone płatności"
                                        value={String(summary.paidCount)}
                                    />
                                    <View className="flex-row items-center justify-between gap-3">
                                        <Text className="text-dense text-muted-foreground">
                                            Po terminie
                                        </Text>
                                        {summary.overdueCount > 0 ? (
                                            <Badge variant="warning">
                                                {String(summary.overdueCount)}
                                            </Badge>
                                        ) : (
                                            <Text className="text-dense">
                                                0
                                            </Text>
                                        )}
                                    </View>
                                </Card>
                            </View>

                            <View className="gap-3">
                                <Heading className="text-section">
                                    Od początku
                                </Heading>
                                <Card className="gap-2">
                                    <DetailRow
                                        label="Wpłaty kursantów"
                                        value={formatPlnAmount(
                                            summary.totalRevenue,
                                            'PLN',
                                        )}
                                    />
                                    <DetailRow
                                        label="Dla szkoły"
                                        value={formatPlnAmount(
                                            summary.totalSellerAmount,
                                            'PLN',
                                        )}
                                    />
                                </Card>
                            </View>

                            {pricing.allowed && (
                                <Link href="/szkola/oferta" asChild>
                                    <Card
                                        className="flex-row items-center justify-between gap-3"
                                        accessibilityRole="button"
                                    >
                                        <View className="flex-1 gap-1">
                                            <Text weight="bold">Oferta</Text>
                                            <Text className="text-dense text-muted-foreground">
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
                            )}

                            <Text className="text-caption text-muted-foreground">
                                Wykresy, zestawienie po kategoriach i
                                rozliczenia z Drively są w panelu na komputerze.
                            </Text>
                        </View>
                    )}
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}
