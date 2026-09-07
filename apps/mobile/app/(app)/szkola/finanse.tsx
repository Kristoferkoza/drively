import { View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Tags } from 'lucide-react-native';

import {
    Card,
    Group,
    Label,
    NavRow,
    QueryState,
    Row,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { fetchSchoolFinances } from '@/features/schoolFinances/api';
import { BRAND_NAME } from '@/lib/brand';
import { formatPlnAmount } from '@/lib/money';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * The school's money on a phone.
 *
 * The panel answers this with a revenue chart, per-category totals, a payment
 * list and a settlement breakdown. Those are desk material. What an owner
 * checks between lessons is narrower: did this month work out, and is anybody
 * late.
 *
 * So the screen is ordered by that question and not by the payload. The plate
 * names the school and carries what it has taken in altogether, because a
 * lifetime total is context rather than news. The month is the news, so it gets
 * the one card and the one marker on this screen, at display size, with nothing
 * else inside the card to share the look. Everything after that is rows, and
 * the only thing wearing a colour is the count that needs somebody to pick up
 * the phone.
 *
 * The price list stays a link rather than a section. It is a different
 * question, asked at a desk, and inlining it would turn a money screen into a
 * menu.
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

    // The gate's refusal line, the skeleton and the retry button carry no
    // horizontal padding of their own, and what they stand in for is a
    // full-bleed plate and full-bleed groups that must not gain any. So the
    // inset belongs to the chrome, and only for as long as the chrome is up.
    const chrome =
        access.status === 'error' || finances.isLoading || !!finances.error;

    // `refetch` ignores a query's `enabled`, and this gesture sits on the
    // Screen, which wraps SchoolGate rather than living inside it. Wired only
    // once there is a school to ask about: on the gate's refusal a pull would
    // otherwise call the endpoint with "undefined" in the path.
    const refresh = schoolUuid ? () => finances.refetch() : undefined;

    return (
        <Screen
            scroll
            edges={['bottom']}
            className={chrome ? 'px-5 pb-6 pt-5' : 'pb-6'}
            onRefresh={refresh}
        >
            <Stack.Screen options={{ title: 'Finanse' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do finansów szkoły."
            >
                <QueryState
                    skeleton="detail"
                    loadingLabel="Wczytuję finanse szkoły"
                    isLoading={finances.isLoading}
                    isError={!!finances.error}
                    onRetry={finances.refetch}
                    errorText="Nie udało się wczytać finansów."
                >
                    {summary && (
                        <View>
                            <ScreenHeader
                                // No plate. The plate carries a short fact that
                                // stands for something, a licence category, and
                                // a school's initial is not one of those.
                                title={
                                    access.activeSchool?.schoolName ||
                                    'Twoja szkoła'
                                }
                                stats={[
                                    {
                                        label: 'Wpłaty łącznie',
                                        value: formatPlnAmount(
                                            summary.totalRevenue,
                                            'PLN',
                                        ),
                                    },
                                    {
                                        label: 'Dla szkoły łącznie',
                                        value: formatPlnAmount(
                                            summary.totalSellerAmount,
                                            'PLN',
                                        ),
                                    },
                                ]}
                            />

                            {/* The one card and the one marker on the screen.
                                It holds a single number, because that number is
                                the reason the screen was opened; the split and
                                the arrears are rows underneath, where they
                                cannot compete with it. */}
                            <Card
                                weight="hero"
                                marker
                                className="mx-5 mt-5 gap-1 py-5"
                            >
                                <Label>Wpłaty kursantów w tym miesiącu</Label>
                                <Text
                                    weight="bold"
                                    className="text-display"
                                    // The one amount outside a Row, so it names
                                    // the figure variant itself (DESIGN.md §5).
                                    style={{ fontVariant: ['tabular-nums'] }}
                                >
                                    {formatPlnAmount(
                                        summary.monthlyRevenue,
                                        'PLN',
                                    )}
                                </Text>
                            </Card>

                            <Group title="Rozliczenie miesiąca">
                                <Row
                                    label="Dla szkoły"
                                    value={formatPlnAmount(
                                        summary.monthlySellerAmount,
                                        'PLN',
                                    )}
                                />
                                <Row
                                    label={`Prowizja ${BRAND_NAME}`}
                                    value={formatPlnAmount(
                                        summary.monthlyPlatformFeeAmount,
                                        'PLN',
                                    )}
                                    last
                                />
                            </Group>

                            <Group title="Płatności">
                                <Row
                                    label="Nierozliczone"
                                    value={formatPlnAmount(
                                        summary.outstandingAmount,
                                        'PLN',
                                    )}
                                />
                                {/* Always this shape, whatever the count says,
                                    so the reader can compare it against
                                    yesterday's glance. What changes when
                                    somebody is late is the tone and the words
                                    beside the number, never the container: red
                                    on its own is a signal only some readers
                                    get. */}
                                <Row
                                    label="Po terminie"
                                    value={String(summary.overdueCount)}
                                    hint={
                                        summary.overdueCount > 0
                                            ? 'wymaga reakcji'
                                            : undefined
                                    }
                                    danger={summary.overdueCount > 0}
                                />
                                <Row
                                    label="Opłacone"
                                    value={String(summary.paidCount)}
                                    last
                                />
                            </Group>

                            {pricing.allowed && (
                                <Group>
                                    <NavRow
                                        icon={Tags}
                                        label="Oferta"
                                        description="Ceny kursów i to, czy dają się porównać w wyszukiwarce."
                                        onPress={() =>
                                            router.push('/szkola/oferta')
                                        }
                                        last
                                    />
                                </Group>
                            )}

                            <Text className="px-5 pt-5 text-caption text-muted-foreground">
                                Wykresy, zestawienie po kategoriach i
                                rozliczenia z {BRAND_NAME} są w panelu na
                                komputerze.
                            </Text>
                        </View>
                    )}
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}
